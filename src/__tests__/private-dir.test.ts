import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cwdHookSpawn } from '../shells';
import type { SettingsProvider } from '../ports';

const settings: SettingsProvider = { get: () => undefined };
const posix = process.platform !== 'win32';

/**
 * The shims a shell runs at startup live under the shared temp root, whose names
 * anyone can work out. Whoever controls the folder controls the shell, so it has
 * to be ours alone, however it got there.
 */
describe.runIf(posix)('the startup shim folder on a shared machine', () => {
    let tmp: string;

    beforeEach(() => {
        tmp = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'fth-private-')));
        fs.chmodSync(tmp, 0o1777);
        vi.stubEnv('TMPDIR', tmp);
    });

    afterEach(() => {
        vi.unstubAllEnvs();
        fs.rmSync(tmp, { recursive: true, force: true });
    });

    const zdotdir = (): string => cwdHookSpawn('/bin/zsh', settings).env.ZDOTDIR;
    const mode = (target: string): number => fs.lstatSync(target).mode & 0o777;

    /** Every folder between the shim folder and the temp root belongs to us alone. */
    function expectPrivate(dir: string): void {
        for (let at = dir; at !== tmp; at = path.dirname(at)) {
            const stat = fs.lstatSync(at);
            expect(stat.isDirectory()).toBe(true);
            expect(stat.uid).toBe(process.getuid!());
            expect(mode(at) & 0o077).toBe(0);
        }
    }

    it('is readable and writable by its owner only', () => {
        const dir = zdotdir();
        expect(dir.startsWith(tmp + path.sep)).toBe(true);
        expectPrivate(dir);
        expect(zdotdir()).toBe(dir);
    });

    it('is not reused when others could have written to it', () => {
        const dir = zdotdir();
        fs.chmodSync(dir, 0o777);
        fs.writeFileSync(path.join(dir, '.zlogin'), 'echo planted\n');

        const next = zdotdir();
        expect(next).not.toBe(dir);
        expectPrivate(next);
        expect(fs.existsSync(path.join(next, '.zlogin'))).toBe(false);
    });

    it('is not followed through a link', () => {
        const dir = zdotdir();
        const elsewhere = path.join(tmp, 'elsewhere');
        fs.rmSync(dir, { recursive: true });
        fs.mkdirSync(elsewhere, { mode: 0o700 });
        fs.symlinkSync(elsewhere, dir);

        const next = zdotdir();
        expectPrivate(next);
        expect(fs.readdirSync(elsewhere)).toEqual([]);
    });

    it.runIf(process.getuid?.() === 0)('is not taken from another user who made it first', () => {
        const dir = zdotdir();
        fs.chownSync(dir, 65534, 65534);
        const next = zdotdir();
        expect(next).not.toBe(dir);
        expectPrivate(next);
    });

    it('does without the hook when the temp root lets anyone replace a folder', () => {
        fs.chmodSync(tmp, 0o777);
        for (const shell of ['/bin/zsh', '/usr/bin/fish', '/usr/bin/pwsh']) {
            expect(cwdHookSpawn(shell, settings)).toEqual({ env: {}, args: [] });
        }
    });

    it('does without the hook when the temp root is unusable, and does not throw', () => {
        vi.stubEnv('TMPDIR', path.join(tmp, 'missing'));
        expect(cwdHookSpawn('/bin/zsh', settings)).toEqual({ env: {}, args: [] });
    });
});

describe('the PowerShell shim path', () => {
    it('stays one quoted string when the temp folder has an apostrophe', () => {
        const root = fs.mkdtempSync(path.join(os.tmpdir(), "fth-o'brien-"));
        if (posix) fs.chmodSync(root, 0o700);
        for (const name of ['TMPDIR', 'TEMP', 'TMP']) vi.stubEnv(name, root);
        try {
            const command = cwdHookSpawn('pwsh', settings).args[2] ?? '';
            const quoted = /^\. '((?:[^']|'')+)'$/.exec(command);
            expect(quoted).not.toBeNull();
            expect(fs.existsSync(quoted![1].split("''").join("'"))).toBe(true);
        } finally {
            vi.unstubAllEnvs();
            fs.rmSync(root, { recursive: true, force: true });
        }
    });
});

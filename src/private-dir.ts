import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

/**
 * A folder under the temp root for files a shell will RUN at startup.
 *
 * On Linux the temp root is shared and the folder's name can be worked out, so
 * another user of the machine can get there first. Whoever controls the folder
 * controls the next shell, so the usual one is used only when it is a real folder
 * that belongs to this user and that nobody else can open. Otherwise a new one
 * with a random name is made, and kept for the life of the process.
 *
 * Null when there is nowhere safe: the caller does without the files.
 */
export function privateTempDir(): string | null {
    try {
        const root = os.tmpdir();
        // Not a secret and not used as one: it keeps two users' names apart.
        const seed = `${os.userInfo().username}|${os.hostname()}`;
        const hash = crypto.createHash('sha256').update(seed).digest('hex').slice(0, 12);
        const usual = path.join(root, `fancy-term-host-${hash}`);
        if (process.platform === 'win32') {
            // The Windows temp folder is already this user's own.
            fs.mkdirSync(usual, { recursive: true });
            return usual;
        }
        if (!keepsOwners(root)) return null;
        try {
            fs.mkdirSync(usual, { mode: 0o700 });
        } catch {
            // It exists, or cannot be made. The check below decides.
        }
        if (isOursAlone(usual)) return usual;
        if (fallback === null || path.dirname(fallback) !== root || !isOursAlone(fallback)) {
            fallback = fs.mkdtempSync(path.join(root, 'fancy-term-host-'));
        }
        return isOursAlone(fallback) ? fallback : null;
    } catch {
        return null;
    }
}

let fallback: string | null = null;

/** A real folder (not a link) that is ours and closed to everybody else. */
function isOursAlone(dir: string): boolean {
    try {
        const stat = fs.lstatSync(dir);
        return stat.isDirectory() && stat.uid === process.getuid?.() && (stat.mode & 0o077) === 0;
    } catch {
        return false;
    }
}

/** False when anyone could rename our folder away: writable by others, and not sticky. */
function keepsOwners(root: string): boolean {
    const { mode } = fs.statSync(root);
    return (mode & 0o022) === 0 || (mode & 0o1000) !== 0;
}

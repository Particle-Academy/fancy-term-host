# Changelog

Notable changes to `@particle-academy/fancy-term-host`.

**BREAKING** marks anything that can stop working on upgrade. This package is
pre-1.0, so breaking changes land in MINOR releases — read those entries before
upgrading.

> Entries below **1.0** were reconstructed from git history when this file was
> introduced, so they summarise commit subjects rather than consumer impact.
> Everything from the next release onward is written by hand, in the same commit
> as the change.

---

## [Unreleased]

## [0.13.1] - 2026-12-24

### Security

- **Shell startup files are written to a folder only this user can use.** The
  working-directory hook for zsh, fish and PowerShell kept its files in a
  predictable folder under the shared temp root and did not check who owned it.
  On a Linux machine with several users, another local user could create that
  folder first and have commands run in your terminals. The folder is now used
  only when it is a real folder that belongs to you and is closed to others;
  otherwise a new one with a random name is made. If the temp root itself is
  unsafe, the shell starts without the hook. All versions that have the hook are
  affected on shared Linux machines. Windows and macOS give each user their own
  temp folder. **What to do:** upgrade, then restart the terminal host.
  Until you can, set `track_cwd` to `off`.
- **Values in the generated service files are escaped.** In a systemd unit or
  the Windows launcher, a `%`, quote, backslash or `$` in a path or an `env`
  value was read as syntax, and a line break could add a directive or a command.
  They now arrive unchanged, and the Windows launcher refuses a value with a line
  break. Nothing to do unless you escaped such values yourself: stop doing that.
- Patch the Vite development dependency tree for GHSA-p4f5-76q4-ffq7; dev-server only; the published package is unchanged.

### Fixed

- PowerShell keeps its working-directory hook when the temp folder's path has an
  apostrophe in it, and a second user on one machine no longer gets an error when
  opening zsh, fish or PowerShell.

### Changed

- **CI: the lab-certificate gate verifies against the lab's rotated key list.**
  The lab's first signing key is retired: certificates it already issued still
  verify, and nothing new it signs ever can. Consumers do nothing.

- **Releases need a lab-run certificate.** `publish.yml` gains a read-only
  `lab-certificate` job that every publishing job needs: a tag is published only
  when the fancy-labs lab has certified that exact version and commit. Consumers
  do nothing; this changes how releases are cut, not what the package does.
- Rebranded the display name to Fancy Dev Kit (README and package description). Package names, the npm scope, URLs and the `fancy-ui` MCP id are unchanged.
- **Docs:** `AGENTS.md` is now the guide to using this package (install, its entries on the Fancy MCP catalog server, API essentials, traps), and it ships in the package. The contributor notes it held moved to `CONTRIBUTING.md`, and `CLAUDE.md` is now a symlink to it. The README points to the MCP server and to `AGENTS.md`. No code changed; nothing to do.
- CI: re-pin org third-party allowlist to 2614224

## [0.13.0] - 2026-11-02

**The detached host moves from `node-pty` to `@particle-academy/fancy-pty`,** on
`main` only. `0.4` stays as it is. The first three items under Changed are the ones
that can need action.

### Changed

- **BREAKING (Windows): the detached host no longer starts a program from its own
  folders.** A name with no directory part is looked up in the system directory, the
  Windows directory and the absolute entries of `PATH`, as the in-process backend does.
  **What you must DO:** nothing for a shell or a program on `PATH`. If you relied on a
  bare name finding a program in the host's folder, or through a relative `PATH` entry,
  ask for it: `.\tool.exe`, or an absolute path. A name with a directory part is
  relative to the host's working directory, not the `cwd` option.

- **BREAKING (every OS): a `.cmd` or `.bat` argument `cmd.exe` would act on is refused
  on the detached host too.** That is `&`, `|`, `<`, `>`, `^`, `%`, `"`, `!`, a line feed
  or a carriage return, and nothing is started. It comes back as a failed create (see
  Fixed). **What you must DO:** nothing for flags, `key=value` and paths with spaces. If
  you need one of those characters, set `windowsVerbatimArguments` and quote it yourself,
  and never do that with text you did not write.

- **A running host is not replaced, so an upgrade does not reach it until it ends.**
  `PROTOCOL_VERSION` stays 2 on purpose, because a bump would end every live terminal.
  A new client attaches to an old host, keeps its terminals and can replay and drive
  them, and that host keeps running `node-pty`, with the program lookup above and its
  retention (#14). If an upgrade removes `node-pty` from disk, new terminals on that old
  host can also fail to start. `HostClient.hostEngine()` says which engine you are
  connected to. **What you must DO to get the fix:** end the old host with
  `shutdownHost()` when you can afford to, which also ends its terminals, so snapshot
  first. The next host started runs this code. The T3+ service is the same: it does not
  reinstall for this, so stop it (`stopHostService`, or `shutdownHost()`).

- **Electron: unpack fancy-pty, all of it.** The hook no longer has a `node-pty` to
  look for. **What you must DO:** in `asarUnpack`, replace
  `**/node_modules/node-pty/**` with `**/node_modules/@particle-academy/fancy-pty/**`.
  Not just `bin/`: the host loads its JavaScript too when it runs from the unpacked tree.
  `fancyTermAfterPack` now returns `ok: false` when the helper for your target is
  missing, and it never moves it. See `docs/packaging.md`.

- **`pid` from the detached host is now fancy-pty's helper, not the shell,** in
  `list()` and in what a warm `create()` returns. The in-process backend has done this
  since 0.10.0. **What you must DO:** nothing if you use it for
  diagnostics or to kill the terminal: killing the helper takes the whole tree. If you
  inspect that process expecting a shell, look at its descendants.

- **`@particle-academy/fancy-pty` is a plain dependency at `>=0.5.0 <2.0`** (was
  optional, `>=0.3.0 <2.0`), because the host has no other engine and 0.4.0 and 0.5.0
  are where the lookup and the batch refusal arrive. It has no build, no install script
  and no dependencies, so `--omit=optional` has nothing left to skip for this package,
  and `./ipc` still loads none of it. On a platform with no helper, `create` fails with
  an error naming it. **What you must DO:** nothing.

- `runtime.nodePtyDir` and `$FANCY_TERM_NODE_PTY` are deprecated: nothing needs an
  ABI-matched build. They still work. **What you must DO:** nothing, or drop them.

- The host now runs a connection's frames one at a time. See Fixed.

### Added

- **A `create-error` event on `HostClient`, and `onCreateError` on
  `subscribeBackendEvents`,** carrying `(id, { message })`. See Fixed.
  **What you must DO:** nothing, unless you want the reason as a value.
- `HostClient.hostEngine()`, `'fancy-pty'` or `'node-pty'`, backed by a new `fancy-pty`
  entry in `hello-ok`'s capabilities. A host from before this release reads as
  `'node-pty'`.
- `resolveFancyPtyDir` and a `fancyPtyDir` option on `fancyTermAfterPack`.

### Removed

- **`node-pty`, from `optionalDependencies` and `devDependencies`.** Nothing in this
  package imports it any more. **What you must DO:** nothing, unless you inject it as
  `ptySpawn` on the in-process backend, in which case add it to your own dependencies.
  Injecting it still works, and `fancyTermAfterPack` still fixes a node-pty it finds.
  The memory, threads and handles it retained per exited terminal in a long-lived host
  (#14) are gone for any host started on this release.

### Security

- **On Windows, the detached host could start a different program than the one named.**
  With `node-pty`, a bare name could resolve to a same-named file in the host's working
  directory or next to the host's executable, or through a relative `PATH` entry, so a
  file placed in one of those folders could run in place of the shell. `node-pty` does
  not refuse batch arguments either. The host now has the rules fancy-pty 0.4.0 and 0.5.0
  gave the in-process backend. A running host keeps the old behaviour until it ends: see
  Changed.

### Fixed

- **A write or kill sent in the same socket read as its `create` was lost.** The host ran
  a connection's frames side by side, and `create` is async, so the later frame found no
  pty and did nothing. They now run in order. **What you must DO:** nothing.

- **A failed `create` on the detached host hung forever, silently.** If the spawn
  failed, the host logged it and answered nothing, and the client swallowed the
  timeout. The caller was left with a terminal listed at pid 0 that accepted writes
  and never fired `exit`. Now the host answers with `create-failed` (additive, so
  `PROTOCOL_VERSION` stays 2), and the client removes the terminal, emits
  `create-error`, then emits the reason as `data`, then `exit` with code 1. A host
  that never answers, which includes one still running from an older release, gets
  the same at the request timeout (10 seconds by default), and is told to kill the
  id in case the terminal starts late.

  `create()` still returns normally, because it returns before the host has
  answered. **What you must DO:** nothing. An app wired to `data` and `exit` now
  shows the reason and closes the terminal.

## [0.12.0] - 2026-11-02

### Added

- **`CreateTerminalOpts.windowsVerbatimArguments`, for running a shell line on
  Windows.** It reaches fancy-pty's `open()` on the in-process backend. On the
  detached host, which runs on node-pty, it becomes node-pty's string form of
  `args`, which does the same thing. `cmd.exe` does not read the `\"` that the
  default quoting produces, so a line with a quoted path failed through
  `cmd.exe /c` even with no spaces in the path: `'\"C:\...\node.exe\"' is not
  recognized`, or `The network path was not found.` with a second quoted argument.

  **All quoting becomes the caller's, so passing untrusted text through it is
  command injection.** Through `cmd.exe /d /s /c`, wrap the line in an outer pair
  of quotes. See the README. Ignored on Linux and macOS. A non-boolean throws.

  **It throws on Windows rather than quoting the line anyway**, if an injected
  `ptySpawn` does not declare `honoursWindowsVerbatimArguments`, or if the running
  detached host predates this release. `hello-ok` gained an optional
  `capabilities` list for that (exported as `HOST_CAPABILITIES`). `PROTOCOL_VERSION`
  stays 2, so an older host still attaches and keeps its terminals.

  The PowerShell cwd hook's launch args are not appended to a verbatim line.

  **What you must DO:** nothing, unless you want the option. The default is off,
  and a spawn without it passes the same options as before. To use it on the
  detached backend, end any host started by an older release (`shutdownHost()`,
  which also ends its terminals). To use it with an injected node-pty, wrap its
  `spawn` as `PtySpawn` describes.

### Changed

- **`@particle-academy/fancy-pty` floor raised to `>=0.3.0 <2.0`**, the first
  release with the option. An older one ignores the unknown field and quotes the
  line. **What you must DO:** nothing. The range only drops releases this option
  cannot work on, and a fresh install already resolved the newest one.

### Security

- Update Vitest to 4.1.12 for security fixes; dev toolchain only, nothing to do.

- **Dev toolchain only — no runtime change, nothing for consumers to do.** The
  lockfile now resolves `vite` 8.3.5 (was 8.2.2), whose bundled
  `launch-editor` fixes GHSA-587h-7wmj-h5pm (HIGH, `fs.existsSync()` check
  bypassable on Windows), GHSA-698v-4r3x-3vcv (`escapeCmdArgs()` omits `%`
  escaping on Windows) and GHSA-r825-w8mm-5pxw (editor CLI flag
  misinterpretation). `vite` is only reached through the test/dev toolchain
  and the published package does not ship our lockfile, so the exposure was
  this repo's own dev server.

## [0.11.1] - 2026-10-21

**An exit can no longer be lost to a throwing listener, or clobber a reused
id.** Nothing to do on upgrade: no API, protocol or dependency change, and every
exit that 0.11.0 delivered is delivered the same way. Install it if you saw a
terminal that finished but stayed listed and never fired `exit`. The sign of that
case is a process warning reading `fancy-pty: a 'exit' listener threw: ...`.

### Fixed

- **A finished pty stayed listed forever, and its `exit` never fired, if a
  listener threw inside the exit path.** On exit the in-process backend flushes
  the pty's last cwd as a synchronous `cwd` event, and through 0.11.0 the
  bookkeeping (`list()`, `isLive`, the scrollback) and the `exit` emit came
  AFTER it. A `cwd` listener that threw, such as an adapter persisting the cwd to
  a database, skipped both. fancy-pty catches a throwing exit listener and
  reports it only as a process warning, so nothing crashed and nothing
  announced the exit. The same applied to a `data` listener that threw on the
  decoder's final flush (`src/fancy-pty.ts`), which runs inside the exit
  callback. Both now run under `try`/`finally`: the pty is unlisted and `exit` is
  emitted first, then the listener's error still propagates and is still
  reported. `kill()` had the same shape for its cleanup and is fixed the same
  way. 0.10.0 had this too; it is not new in 0.11.0. Matches the symptom in
  Genie's Windows leak check for beta.34 ("the pty never reported its exit",
  host count 1, no live processes). That match is not a confirmed cause; see
  `bench/exit-stress.mjs`.
- **A late exit from a killed pty no longer clobbers a new pty created with the
  same id** (listed as "known, not fixed" in 0.11.0's AGENTS.md). The old pty's
  `onExit` deleted the replacement's entries by id and emitted an `exit` for it.
  An exit from a pty that is no longer the registered one is now ignored. A
  killed pty that was NOT replaced still emits its `exit` as before, so a
  consumer that kills and then waits for `exit` is unaffected.

### Added

- **`bench/exit-stress.mjs`**: opens N real ptys through the in-process backend
  (argv, typed or type-ahead commands; any shell), waits for each exit with a
  timeout, and reports lost exits, the live count afterwards and any process
  warnings. `--from <dir>` runs it against the install in a consumer's tree.

## [0.11.0] - 2026-10-20

**Scrollback without an O(n) copy per chunk** (Genie F5, 2.0.0-beta.33). Nothing
to do on upgrade: every reader returns what it returned in 0.10.0, proven by a
contract suite that ran green against 0.10.0 BEFORE the storage was replaced.
The `@particle-academy/fancy-pty` dependency and its range are unchanged.

### Measured

100 MiB through one pty's onData path, v0.10.0 vs this code, built and run in
the SAME GitHub runner job (`.github/workflows/bench.yml`, run 39505332860),
two alternating rounds each:

| chunk | build | CPU ms (user+sys) | peak JS heap MiB | max RSS MiB |
|---|---|---|---|---|
| 4 KiB | 0.10.0 | 13,044 / 12,970 | 77.9 / 75.0 | 134.4 / 141.9 |
| 4 KiB | 0.11.0 | 77 / 81 | 21.9 / 22.8 | 92.2 / 92.2 |
| 1 KiB | 0.10.0 | 52,543 / 52,526 | 77.5 / 73.6 | 138.9 / 133.6 |
| 1 KiB | 0.11.0 | 82 / 80 | 21.8 / 21.8 | 90.9 / 91.1 |

Every run checked its final scrollback against the last 1,000,000 code units
of the stream (`ok: true`). Most of 0.10.0's cost was SYSTEM time (~85%):
allocating and freeing a fresh ~1 MB string per chunk, not the copying alone.
Absolute numbers vary by runner -- the same 0.10.0 build took 8.5 s at 4 KiB
on the control run (39504832053, old vs old, within 3%) -- so compare within
one run. Command:
`node --expose-gc bench/scrollback.mjs <distDir> --mb 100 --chunk 4096`.

### Changed

- **The scrollback is a chunk list, not a string rebuilt on every chunk.**
  Through 0.10.0 each of the three copies (in-process backend, HostClient
  mirror, detached pty-host) did `buf + data` and then `slice(-1_000_000)`.
  The concatenation is cheap in V8, but the slice flattens it, so once a pty's
  buffer was full **every chunk copied ~1,000,000 code units** on the thread
  that owns the backend -- for an Electron app, the main thread. All three now
  share `Scrollback` (`src/scrollback.ts`): append is amortised O(chunk), the
  front is trimmed by dropping whole chunks plus an offset, and the joined
  string is built on READ and cached until the next write.
- **The cost moved from write to read, and that is the trade.** `getScrollback`
  and a warm-attach `create` now join the chunks (O(retained), once, then
  cached); in 0.10.0 they returned an existing string. They are called on
  attach and at quit-time snapshot, not per chunk. If you poll `getScrollback`
  on a busy pty, each call after new output pays one join.

### Added

- **`CreateTerminalOpts.scrollbackMax`** -- a per-pty cap in UTF-16 code units,
  default 1,000,000 (unchanged). A supervised or background pty can keep less;
  `0` keeps nothing while still streaming every chunk. Fixed at spawn. Honoured
  by the in-process backend, the HostClient mirror and the detached pty-host; a
  pty-host older than 0.11.0 ignores the field and keeps the default (additive,
  no protocol version change).
- **`Scrollback`, `DEFAULT_SCROLLBACK_MAX`, `resolveScrollbackMax`** exported,
  for a consumer keeping its own bounded buffer.
- **The scrollback's observable contract is now pinned by tests**
  (`src/__tests__/scrollback-contract.test.ts`), written against 0.10.0's
  storage before it is replaced: the last 1,000,000 code units exactly, chunk
  boundaries, surrogate pairs split across chunks, the warm-attach replay, the
  HostClient mirror, and the two trimming quirks below.
- **`bench/scrollback.mjs`** pushes N MiB through one pty's onData path in a
  BUILT backend and prints CPU time, wall time, peak heap and max RSS as JSON,
  and checks the final scrollback is correct. `.github/workflows/bench.yml`
  runs it old-vs-new on the same CI runner.

### Unchanged on purpose (0.10.0 quirks, now pinned rather than fixed)

- **Trimming counts UTF-16 code units, not characters.** A cut can fall between
  the halves of a surrogate pair, so a full scrollback can begin with a lone
  low surrogate (one replacement glyph in the first cell of a replay).
- **Trimming is not escape-aware.** A full scrollback can begin partway through
  an escape sequence (e.g. `5;196m` left over from an SGR). A replay already
  starts mid-stream, so renderers have always had to tolerate this.
- Both are separate decisions from this change and were left as they were.

## [0.10.0] - 2026-10-11

**0.10.0-rc.1 promoted to `latest`.** The code is identical to rc.1 — same
commit content, no src change between them — so if you already took
`@particle-academy/fancy-term-host@next` you have this. What changed is the
evidence behind it, and one claim that turned out to be wrong.

Everything in the rc.1 entry below applies and is not repeated here. Read that
one for what the release actually does; this entry is only about what is now
proven.

### Verified

- **The acceptance, from `claude · tynn`'s record** (`genie2` PR #12), on rc.1 +
  `fancy-pty@0.1.2` in the `genie-test-windows` VM: the leak check as a GATE at
  0.000 threads / 0.00 handles / 0.011 MB per exited pty, against node-pty's
  1.07 / 18.3 / 13.3 MB **in the same VM on the same workload**; host threads 12
  → 12 with 20 live; "agents hold no pty" 12/12; 652 tests; window smoke 1–40
  and the layout sweep; and the installed-app update proof with every control —
  a codex session running and a Workspace terminal open when `install()` is
  asked, exactly one `fancy-pty-helper.exe` under the install dir, then 0 agent
  processes and 0 helpers after quit and relaunch. Linux the same set, green.

- **CI now covers the two commits that make up this release.** It did not
  before: `ci.yml` triggers on `push: [main]` and `pull_request`, and the work
  sat on a branch that was pushed without a PR — so the last CI run was on the
  commit where the fancy-pty adapter was still INERT, and the commit that
  actually switches the default backend had never been tested by CI at all. The
  rc.1 "Publish to npm" run was green, but that is the publish workflow, not the
  test lane. Closed before tagging.

- **#4 is now measured, which it previously was not** — see the correction in
  the rc.1 entry. `fancy-pty` 0.1.3 ships `npm run verify:flash`: 8 spawn/kill
  cycles on `win32-x64` created 8 `PseudoConsoleWindow`s and showed **0**, on a
  probe that runs a positive control first and reports VOID rather than PASS if
  it cannot see a console it opened itself. The naive version of that check
  would have been wrong in the reassuring direction, since ConPTY creates a
  window per pty regardless — the discriminator is the `SHOW`, not the window.
  Measured on an interactive desktop; #4 originally appeared under the
  windowless detached service host, so that is a narrower claim than the
  architectural one (this package's engine ships no agent process at all).

### Changed

- **SCOPE: the engine swap covers the IN-PROCESS backend only. Tier 3 — the
  detached pty-host — still runs `node-pty`, and still has node-pty's retention
  profile.** Stated here because the rc.1 entry below did not say so, and a
  reader who takes "an exited terminal cannot retain anything here" together
  with the `genie#805` framing will reasonably conclude the leak is fixed for
  them. On Tier 3 it is not.

  `src/pty-host.ts` imports `spawn` from `node-pty` directly. The injected
  engine port (`BackendDeps.ptySpawn`) exists only in `manager.ts`, so there is
  no consumer opt-out for the detached host either. The two backends are
  mutually exclusive — `selectBackend` chooses one at startup — so a consumer on
  Tier 3 gets none of this release's engine change.

  **And that is the longer-lived of the two hosts**, which is what makes it
  worth a bullet rather than a footnote: Tier 1/2 ptys die when the app quits,
  while Tier 3 ptys are designed to survive a full quit, so the detached host is
  the one that accumulates. It is also where the crash in #13 happened —
  `mode=standalone`, `pty-host.js`, 21.6 minutes of uptime holding 22 terminals.

  Tracked in #14. Not changed in this release because swapping the detached host
  needs its own acceptance run, and whether it takes an injected port or a hard
  swap is a design decision rather than a defect fix.

- **`@particle-academy/fancy-pty` resolves to 0.1.3, not the 0.1.2 the
  acceptance ran on**, because the optional dependency is `>=0.1.1 <2.0` and
  that is correct — a first-party sibling is maintained, not frozen. 0.1.3 is
  error-visibility only and changes nothing about spawning: an `error` with no
  registered listener now also reaches `process.stderr`, and a synchronous spawn
  failure names the package and the path. Both are strictly better here, since
  this package forwards `onError` into the terminal data stream — right for a
  pty that opened and then broke, useless for one that never opened. Flagged
  rather than buried: the combination that was accepted and the combination a
  consumer resolves are not the same two versions.

## [0.10.0-rc.1] - 2026-10-10

A **prerelease under the `next` dist-tag**, not `latest`. It exists so
`claude · tynn`'s Windows VM acceptance can run the engine swap on an
**INSTALLED** app — which is the only place the packaging, the asar unpack and
the orphan scan are real.

A git dependency was the obvious alternative and does not work: this package has
`prepublishOnly: tsup` and no `prepare`, and `dist/` is not committed, so
`github:Particle-Academy/fancy-term-host#fancy-pty-backend` installs with no
build output at all. Found by `claude · tynn` before trying it.

Consume it explicitly — `npm install @particle-academy/fancy-term-host@next` —
and expect `0.10.0` proper to follow once the acceptance is green.

### Changed

- **The in-process backend now runs on `@particle-academy/fancy-pty` by
  default**, replacing `node-pty`. The engine is an injected port
  (`BackendDeps.ptySpawn`) whose signature is deliberately node-pty-shaped, so
  passing node-pty's own `spawn` back in is one line — kept available because
  the `darwin-x64` and `win32-arm64` builds have not run natively anywhere yet,
  though their code paths have on the other arch of each OS.

  **Nothing a consumer calls changes.** Same four verbs, same two events, same
  T1/T2/T3 persistence, same OSC 7 cwd tracking.

  Why: `Renaissance-Analytics/genie#805`, reproduced from clean by
  `claude · tynn` on a Windows 11 VM against this package at 0.9.0 — node-pty
  retains **1.067 threads, 18.27 handles and 13.303 MB per EXITED pty** at 3.3 s
  per spawn, and 120 cycles exhausted a machine in six minutes. fancy-pty gives
  each pty its own process, so an exited terminal cannot retain anything here.
  Measured on four platforms: 0.000 threads, 0.000 handles, <= 0.044 MB.

- **`useConptyDll` is gone, and its absence is the point.** It selected
  node-pty's bundled modern ConPTY because the legacy path allocated a visible
  console under the windowless detached host and its kill path forked an
  un-hidden agent that flashed a console and crashed with "AttachConsole
  failed" (#4). fancy-pty uses the in-box pseudoconsole API directly and ships
  no agent process, so there is no second executable to pop a window, crash, or
  orphan.

  **Correction, 2026-10-11.** This entry originally said #4 was "still re-proved
  rather than assumed — it is in the Windows VM acceptance set". It was not. The
  acceptance covered the window smoke (steps 1–40) and the helper is spawned
  with `windowsHide`, but nothing in it asserted "no console window appeared" as
  its own control, so the sentence claimed a measurement that had not been made.
  Caught by checking the acceptance record rather than this file while preparing
  0.10.0. #4 is now genuinely measured — see the 0.10.0 entry.

- node-pty's `name` option is not carried over either. It wins over `env.TERM`
  in node-pty, and once replaced a caller's TERM with a terminfo lacking `Ms`
  so OSC 52 clipboard copy never fired. fancy-pty has no such option, and a
  test asserts the adapter does not reintroduce one.

### Added

- `src/__tests__/default-engine.test.ts` — drives the DEFAULT engine through
  both BUILT halves with a real shell. It exists because 187 tests passed over
  a bug that made the default engine dead in ESM: `engineFor` used a bare
  `require()`, which works in the CJS output and throws
  `Dynamic require of "…" is not supported` in the ESM one. Every other test
  injects `ptySpawn`, so none of them ever walked that branch — and the ESM
  entry is the one an Electron main bundle uses.

### Fixed

- The three remaining `vi.mock('node-pty')` module mocks are gone; those tests
  inject a fake through `ptySpawn` like the `SettingsProvider` and
  `SnapshotStore` doubles already did. A module mock was the last thing
  reaching around the seam, and it broke the moment the engine stopped being
  imported by name.

### Added

- **A `fancy-pty` backend adapter** (`src/fancy-pty.ts`), inert until wired —
  an `IPty`-shaped shim over `fancy-pty`'s six calls, so the engine can be
  swapped at the one seam where the two disagree while T1/T2/T3 persistence,
  the scrollback and OSC 7 cwd tracking stay untouched and keep their tests.

  `open` is INJECTED rather than imported, which is why this ships before
  `@particle-academy/fancy-pty` exists on the registry: the adapter's logic is
  the part that can be wrong, and it is fully covered now (12 tests, no native
  module, no pty, no platform) rather than after a publish.

  It reconciles three differences, each a real defect if it is not:
  **node-pty yields strings where fancy-pty yields Buffers** (a per-chunk
  `toString('utf8')` corrupts multi-byte characters split across chunk
  boundaries — verified by sabotage: the naive decode fails two of these tests
  and passes every ASCII one); `spawn(file, args)` versus one `argv` list; and
  node-pty's `{ exitCode, signal }` versus fancy-pty's single `128 + signal`
  code, decomposed so existing exit handling is unchanged.

  Two node-pty options are deliberately dropped. **`useConptyDll`** existed to
  avoid the legacy in-box ConPTY path, whose kill routine forked an un-hidden
  agent that flashed a console and crashed with "AttachConsole failed" (#4);
  fancy-pty ships no agent process, so the workaround is not ported because the
  failure cannot occur. **`name`** wins over `env.TERM` in node-pty and once
  silently replaced a caller's TERM with a terminfo lacking `Ms`, so OSC 52
  clipboard copy never fired — fancy-pty has no such option, and a test asserts
  the adapter does not reintroduce it.

  Faults now reach the user: `fancy-pty` reports a failed spawn or a dead
  helper, which node-pty had no channel for, and the adapter writes them into
  the terminal stream rather than swallowing them.

### Why

- `Renaissance-Analytics/genie#805`, reproduced from clean by `claude · tynn`
  on a Windows 11 VM against this package at 0.9.0: **node-pty retains 1.067
  threads, 18.27 handles and 13.303 MB per EXITED pty**, at 3.3 s per spawn —
  120 cycles exhausted a machine in six minutes. fancy-pty gives each pty its
  own process, so an exited terminal cannot retain anything in this one.

### Changed

- **`docs/packaging.md` now tells you to set `npmRebuild: false`** — the previous
  advice ("run `electron-builder install-app-deps` / `electron-rebuild`") was
  wrong for `node-pty` 1.x and actively breaks packaging off CI. node-pty 1.x is
  a **Node-API** addon (`node-addon-api`), so its ABI does not move with the
  Electron version, and it ships prebuilds for darwin/win32 × x64/arm64 that
  `lib/utils.js` loads when `build/Release` holds no `.node`. The rebuild it
  replaces produces nothing more compatible — while requiring Python + MSVC,
  which GitHub's runners have and a clean Windows does not (`Could not find any
  Python installation to use`). Measured end-to-end in a Windows test VM by
  `claude · tynn`: with `npmRebuild: false`, electron-builder →
  `already-present` → silent NSIS install → a real PTY in the installed app.
  Documentation only; no code changed.

- Documented two things a clean machine needs that a CI runner hides: a fresh
  Windows has **no VC++ redistributable**, so every `.node` addon fails with
  `Cannot find native binding` (install `vc_redist.x64`); and **Linux has no
  node-pty prebuild**, so a C++ toolchain is still needed at `npm install` time
  there — `npmRebuild: false` removes only the *packaging*-time rebuild.

- Documented a **cross-arch hole in `already-present`**: node-pty's own
  `postinstall` copies a **host-arch** `conpty.dll` into `build/Release/conpty/`,
  and the hook's present-files check runs before any arch selection — so packing
  an arm64 app on an x64 Windows host returns
  `{ action: 'already-present', ok: true }` over the wrong-arch dll. Neither
  `arch` nor `conptySource` can override it. Same-arch builds are unaffected;
  the doc gives the workaround (remove the directory first). A code fix is a
  judgement call and is being raised rather than guessed at.

## [0.9.0] — 2026-10-10

### Fixed

- **`node-pty` is now an `optionalDependency` instead of a `peerDependency`, because
  electron-builder NEVER PACKED IT.** If you ship an Electron app built against
  0.7.0 or 0.8.0, **your installer almost certainly contains no node-pty at all**
  and the build told you everything was fine. Upgrade, rebuild, and check.

  `app-builder-lib` constructs the `node_modules` it packs from
  `{ ...dependencies, ...optionalDependencies }` and nothing else — see
  `out/node-module-collector/nodeModulesCollector.js:169` in 26.15.3:

  ```js
  isProdDependency(depName, pkg) {
      const prodDeps = { ...pkg.dependencies, ...pkg.optionalDependencies };
      return prodDeps[depName] != null;
  }
  ```

  **`peerDependencies` appears nowhere in that collector**, and `files` globs
  cannot add to `node_modules`. The peer shape had a real argument behind it (one
  native build per app, the consumer owning the Electron ABI rebuild) and it was
  simply unreachable in practice.

  Found by `claude · genie2` on the first real run of our own
  `fancyTermAfterPack` hook — on both platforms — after the manifest, the `files`
  globs and a green build had all agreed nothing was wrong. Three channels said
  fine; the one that looked at the packaged output said otherwise and was right.
  The citation was then verified against the published tarball rather than taken
  on faith.

  **What you must DO: almost certainly just remove `node-pty` from your own
  manifest** — npm now installs it as ours, and you can stop naming it. Keep your
  `asarUnpack` and your `fancyTermAfterPack` call exactly as they are. **If you
  ship only the pure-JS `./ipc` subpath**, `npm install --omit=optional` skips the
  native build; that subpath exists to be native-free (#12) and still is.

  **Why optional and not a plain `dependency`** (the owner's decision, 2026-10-10):
  optional deps *are* collected, so the installer gets node-pty, while an
  `./ipc`-only consumer keeps a way out of the native build. The accepted trade is
  that a failed native build surfaces when a PTY is first requested rather than at
  install time — tolerable precisely because a packaged app cannot get past
  `fancyTermAfterPack` with a missing build.

### Changed

- **BREAKING if you relied on the peer warning to tell you to install
  `node-pty`.** There is no peer entry any more, so npm will not warn about a
  missing or mismatched one — it just installs ours. Nothing to do unless you were
  deliberately pinning a different version, in which case declare it yourself and
  npm will dedupe.

- `src/__tests__/packaging.test.ts` pins the shape: node-pty must be an
  optionalDependency, must NOT be a peer, must appear in exactly ONE section, and
  its range must equal the `devDependencies` range we actually test against.
  Sabotage-verified — moving it back to `peerDependencies` fails 4, declaring it
  in both places fails 2, drifting the range off the tested one fails 1.

## [0.8.0] — 2026-10-10

### Added

- **The encryption posture of snapshots is now readable through the API** —
  `SnapshotStore.encrypting(): boolean` and `SnapshotRead.encrypted: boolean`.

  ```ts
  const snapshots = createSnapshotStore({ baseDir, encryptor });

  // Assert at startup. Fails loudly the day safeStorage stops being wired.
  if (!snapshots.encrypting()) throw new Error("terminal snapshots would be plaintext");

  // And how a file on disk was ACTUALLY stored:
  snapshots.readSnapshot(id)?.encrypted;
  ```

  **The two answer different questions and can disagree**, which is the point:
  a snapshot written before encryption was wired reads back
  `encrypted: false` in a process where `encrypting()` is `true`. You need both
  to tell "we are safe now" from "we still have plaintext on disk to clean up".

  **Why this exists.** A consumer shipped plaintext snapshots because its
  `Encryptor` reported unavailable — not for the reason the fallback exists (the
  OS genuinely cannot encrypt) but because the module was loading outside
  Electron for a live check. **A development condition wearing the fallback's
  clothes**, in a buffer where people type passwords and paste tokens. It was
  undetectable from outside: the only signal was a `console.warn` fired ONCE per
  process, and the only reliable check was reading this module's magic byte —
  coupling a consumer to our file format to answer a question about their own
  security posture. Reported by `claude · genie2`, who asked for exactly this
  rather than taking the coupling.

- `encrypting()` **never throws.** A throwing `Encryptor` reads as `false`,
  because an assertion that can crash at startup is worse than the thing it
  guards against.

### Changed

- **BREAKING for anyone who IMPLEMENTS `SnapshotStore` themselves** — the
  interface gained a required `encrypting()` method, so a hand-rolled store no
  longer satisfies the type. **If you use `createSnapshotStore` (the documented
  path) there is nothing to do**; the factory supplies it.

  To fix a custom store, return whether a write would encrypt — or `() => false`
  if it does not persist, which is what this package's own inert default store
  now says. Adding it caught five implementations in this repo, which is the
  measure of how breaking it actually is: real, and a one-line fix each.

  The deliberate non-change: **no fail-closed `requireEncryption` option.** The
  documented trade is that a non-functional resume is worse than a plaintext
  scrollback on disk, and reversing that in a package default would be wrong.
  These two accessors are what let a consumer impose a stricter policy on
  themselves without this package choosing it for everyone — which is where that
  decision belongs. `claude · genie2` independently reached the same conclusion.

### Fixed

- **`CHANGELOG.md` is now in the published tarball.** `files` did not whitelist it, so npm never shipped it — and this package puts breaking changes in MINOR releases and tells you in the README to read the entry before taking one. The instruction existed for the author, who has the file, and not for the consumer, who is the only one being instructed. Nothing for you to do; the file simply arrives from this release on.

### Security

- `source-map-js` is pinned forward to `^1.2.2` via `overrides`. Versions up to
  1.2.1 allow an event-loop denial of service through indexed source-map section
  offsets, and it arrives here transitively through the build toolchain.
  **Nothing for a consumer to do, and no runtime change**: an npm package does
  not ship a lockfile, so this governs builds OF this repo, not anything
  installed FROM it. Recorded rather than left silent because the override it
  sits beside — `shell-quote` `^1.9.0`, added for an earlier advisory — was
  carried with no note of why, and had drifted back inside the vulnerable range
  before anyone looked.

## [0.7.0] — 2026-10-07

### Fixed

- **A create for a pty id can no longer overlap a dispose of the same id** (#13).
  `kill` did this:

  ```ts
  e.pty.kill();        // native teardown STARTS
  ptys.delete(msg.id); // the id is free again IMMEDIATELY
  ```

  On Windows `kill()` signals the process and returns; closing the pseudoconsole
  and joining ConPTY's agent threads finish afterwards, and `onExit` is what says
  they did. Deleting the entry in the same tick therefore freed the id **while the
  old pseudoconsole was still being destroyed**, so a `create` arriving in that
  window spawned a SECOND native pseudoconsole against an id whose first one was
  mid-destruction.

  The host that died with `0xC0000005` — taking all 22 terminals on the machine
  with it — had been taking ~2,678 spawn requests across **three distinct ids**,
  one create about every 1.8 seconds for over an hour: exactly the cadence that
  lands creates inside teardown windows.

  **This is not a claim to have found that crash's cause.** The reporter retracted
  the reused-id theory after a second pty-host racing the first was fixed in the
  surrounding app, and that explains the fault at least as well. The rule stands on
  its own regardless: a create must not overlap a dispose of the same id, and a
  lost race deserves an error rather than a native fault that takes every terminal
  with it.

  The lifecycle moved into `PtyRegistry`, which holds an id's slot until `onExit`
  confirms teardown — bounded by a watchdog, because a dispose that never reports
  completion would otherwise strand the id forever. A terminal that fails to start
  is recoverable; a host that stops answering for one id is not. A disposing pty
  reads as absent from `get`/`list`/the idle count, so nothing writes to a pty
  whose handles are closing.

  **What a consumer must DO: nothing.** Attaching to a live terminal is unchanged
  (still returns the existing pty with its scrollback), and the only behaviour
  that moved is a create against an id that is *still being killed*, which
  previously produced undefined native behaviour.

### Added

- **The host asks for a diagnostic report if it dies of a fatal error** (#13).
  When it crashed, the only evidence was an exit code in another process's log —
  Windows Error Reporting produced nothing usable and there were no Crashpad
  reports, so a fault that killed every terminal on the machine was undiagnosable
  afterwards. `process.report.reportOnFatalError` is now on, with reports under
  `<userData>/pty-host/reports`.

  `reportOnFatalError` is the one knob that covers a NATIVE fault. A JS
  `try/catch` cannot: an access violation is not an exception, which is why
  wrapping the `spawn` call — the report's first suggestion — would not have
  contained this. Set at runtime rather than as an argv flag because the detached
  host is launched by the embedding app through the `spawnDetached` port, so this
  package does not control its own command line. Best-effort: a host that will not
  start because it could not arrange its own crash reporting is worse than one
  that starts without it.

## [0.6.0] — 2026-09-14

### Added

- **`@particle-academy/fancy-term-host/ipc`: the transport with no native module** (#12). The framing codec (`encodeFrame`, `FrameDecoder`, `MAX_FRAME`) and the per-user pipe/socket and pidfile helpers were always free of native code, but the only entry exporting them was the root, and its bundle opens with `import { spawn } from 'node-pty'`. A second per-user host that must ship without native dependencies had to load node-pty or copy the code. The new subpath loads neither node-pty nor electron, which a test checks on a fresh build of the package, and it is the same implementation the pty-host uses, not a copy.
- **The codec is generic.** `encodeFrame<T>(msg)` and `new FrameDecoder<T>().push(): T[]` carry a caller's own message union, with no cast through the pty-host's `Frame`. The root entry's `encodeFrame` and `FrameDecoder` keep their `Frame` typing.
- **Hosts can be named.** `socketPathFor`, `pidfilePath`, `writePidfile`, `readPidfile` and `deletePidfile` take an optional `name`, so a second host gets its own pipe (`genie-<name>-<userhash>`), socket (`<name>.sock`, with the same short-path fallback) and pidfile (`<name>.json`). An invalid name throws a `TypeError` rather than being cleaned up. `pidfileUsable(pf, protocolVersion)` checks a pidfile against the reader's own protocol version. `DEFAULT_HOST_NAME` (`'ptyhost'`) is exported.

  **What you must do:** nothing. Every new parameter is optional and defaults to the pty-host, whose pipe, socket, pidfile and wire format (`PROTOCOL_VERSION` 2) are unchanged.

## [0.5.0] — 2026-08-14

### Fixed

- **Windows: a pty-host death left no trace at all** (#10). The `.cmd` launcher written by `windowsTask()` ran the host with no output redirection and no stdin detach, and consumers on machines where `schtasks /Create` is policy-denied launch it through a hidden `wscript`, which discards the inherited console. Since one host backs every terminal in a session, the symptom downstream was "all terminals froze, no sign of a crash" — with nothing to read afterwards.

  0.4.0 added `logDir` and wired stdio capture for launchd (`StandardOutPath`/`StandardErrorPath`) and systemd (journald); Windows was the one platform never updated, and the only one whose host death was undiagnosable. It now appends to `<logDir>\ptyhost.out.log` / `ptyhost.err.log` and redirects stdin from `nul`, which also hardens against the unexpected-EOF read that produces a silent `EPIPE` exit.

  **What you must do:** nothing in code. The launcher's contents changed, so the service revision differs and the descriptor will be rewritten on next install — expected, not an error.

- **A hung host is now detectable** (#11). The host's `uncaughtException` handler is deliberately non-fatal, so a wedged host keeps its socket **open**: no `'close'`, no `'error'`, and therefore no signal a consumer could bind to. A `ping`/`pong` pair had existed on both sides the whole time — the host answers `ping` — and the client never sent one.

  `HostClient` now heartbeats and treats a missed `pong` as host loss, emitting the existing `'error'` event, so the wedged case reaches the same fallback path a clean death already did.

- **In-flight requests are bounded and are failed on connection loss.** `request()` registered a resolver with no timeout and no rejector, so a pending entry could never be settled by anything but a reply — it leaked on a dead socket and its caller's reconciliation never ran. Requests now time out, and any still in flight are rejected when the socket closes or the client disconnects.

### Added

- **`HostClientOptions`** on `HostClient.connect(socketPath, snapshots, timeoutMs, options)` — `requestTimeoutMs` (default 10s) and `heartbeatIntervalMs` (default 5s; `0` disables the heartbeat). Both are optional and the existing three-argument call is unchanged.

### Notes

- Recovery is still the consumer's job: no descriptor auto-restarts the host (launchd `KeepAlive=false`, systemd `Restart=no`, Windows `ONLOGON` only), and a lost host reverts to the in-process backend without respawning or re-creating ids. This release makes the loss **detectable**, which is the prerequisite; the respawn/reattach stance is a separate decision.

## 0.4.0 — 2026-08-07

### Changed

- **BREAKING — Node 18 is no longer supported.** `engines.node` moves from `>=18` to `>=22`.

  **What you must do:** on Node 22 or newer, nothing. Note npm only *warns* on an `engines` mismatch while **pnpm fails the install**, so this surfaces differently depending on your package manager. Node 18 is end-of-life and 20 is maintenance-only.

### Why

These are the kit 0.5 platform floors, applied across every package at once so a consumer never has to resolve a mix. **No API changed, nothing was removed, nothing was renamed** — only what the package requires.

## 0.3.1 — 2026-07-15

### Fixed

- **electron:** afterPack picks conpty.dll by target arch (#9)

## 0.3.0 — 2026-07-15

### Added

- **electron:** ship an afterPack node-pty packaging fix (#7)

### Fixed

- **host:** reap a wedged/stale pty-host so a fresh one reclaims the pipe (#8)
- **shells:** real macOS login shell + full zsh startup chain (#5, #6)

## 0.2.3 — 2026-06-29

### Fixed

- **pty-host:** set useConptyDll on the DETACHED host spawn (closes #4)

## 0.2.2 — 2026-06-29

### Changed

- Set $TERM via node-pty `name` so the pty advertises Ms (OSC 52 clipboard)

## 0.2.1 — 2026-06-28

### Changed

- Use node-pty bundled ConPTY (useConptyDll) to stop stray console windows

## 0.2.0 — 2026-06-14

### Added

- run the pty-host as a per-user OS service (#2)

## 0.1.2 — 2026-06-14

### Added

- **host:** graceful shutdownHost() — clean detached-host teardown (#2)

## 0.1.1 — 2026-06-14

### Fixed

- native-convert + validate spawn cwd (Git Bash MSYS path → Windows 267)

## 0.1.0 — 2026-06-14

### Added

- initial release — headless Node terminal backend for fancy-term

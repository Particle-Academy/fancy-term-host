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

## [0.3.2] - 2026-12-24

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

### Fixed

- PowerShell keeps its working-directory hook when the temp folder's path has an
  apostrophe in it, and a second user on one machine no longer gets an error when
  opening zsh, fish or PowerShell.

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

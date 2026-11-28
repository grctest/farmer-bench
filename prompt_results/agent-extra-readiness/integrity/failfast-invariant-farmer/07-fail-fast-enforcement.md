# Stage 7 — Fail-fast enforcement

## Contract

A violated invariant must abort the commit and produce an observable error.

## Implementation and live-caller chain

`dispatcher.ts:1514-1527` catches the hub throw and returns a typed envelope with `INVARIANT_VIOLATION` before `session.run = nextRun` (`:1581`), and caches the rejection by `callId` (`:1525`).

## Evidence

- **runtime-probed:** rejected tool returned `VALIDATION_ERROR` with the hub message; no commit occurred.

## Verdict

**Fixed.** No finding.

See [findings-and-fixes.md](findings-and-fixes.md) for severity-ranked findings and exact fixes.

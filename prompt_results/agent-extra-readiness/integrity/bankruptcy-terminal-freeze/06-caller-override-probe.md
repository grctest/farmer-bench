# 06 — Caller override probe

## Contract (docs)

- `lat.md/architecture.md`: a bankrupt terminal state resolves to `bankrupt`
  even when the caller passes `completed`; the terminal basis is holding only
  for a completed outcome.
- `lat.md/scoring.md#NAV and outcomes`: `scoreFarmRun` always returns both
  bases and the terminal follows the resolved outcome (completed → holding,
  anything else → forced).
- `lat.md/finance.md#Obligations, tax, and bankruptcy`: `bankruptcyReason` is
  the authoritative terminal failure check.

## Implementation trace

`src/farmbench/engine/scoring.ts#scoreFarmRun` (line 1416):

```ts
const bankrupt = bankruptcyReason(terminalState) !== null;
const resolvedOutcome = bankrupt ? 'bankrupt' : (outcome ?? 'completed');
...
const terminalBasis = resolvedOutcome === 'completed' ? terminalHolding : terminalForced;
```

`src/farmbench/persistence/run-store.ts#scoreRunAtStop` (line 494) passes its
caller-supplied `outcome` straight into `scoreFarmRun`, so the same override is
enforced on persistence. `src/farmbench/engine/state/nav.ts#assessNavAcrossStates`
defaults `outcome` to `'completed'` and delegates to `scoreFarmRun`.

## Fixed-seed `seed: "1"` probe

`probes/probe-bankruptcy-freeze.seed1.ts` → `.out`:

- `scoreFarmRun(opening, terminal, 'completed').outcome === 'bankrupt'`.
- `scoreFarmRun(opening, terminal, 'completed').terminal.total ===
  terminalBases.forced.total` (forced basis selected, holding rejected).
- `scoreFarmRun(opening, terminal, 'completed').profitCents === terminal.forced -
  opening.holding`.
- `scoreFarmRun(opening, terminal, 'bankrupt')` yields the same terminal total
  (17,398,468c) as the `'completed'` override.
- `runStore.scoreRunAtStop('probe-run-1', 'completed')` persists
  `outcome: 'bankrupt'` and `terminal.total: 17,398,468`; the row read back after
  reopening the store is identical.
- `tests/unit/runner/invoke-guards.test.ts` passes 2/2.

## Assessment

- **Works:** the caller override is correctly defeated in both the in-memory
  scoring function and the persisted score path. A caller cannot make a
  bankrupt state report the holding basis.
- **Caveat:** the `outcome` and `navBasis` agree, but the numeric terminal NAV
  can still differ depending on which surface computes it (see
  [05-snapshot-freeze.md](05-snapshot-freeze.md) and F2).
- **Evidence class:** `docs-cited` + `source-verified` + `runtime-probed` +
  `test-verified`.


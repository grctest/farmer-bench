# Stage 2 — Preparation

Stage verdict: **Partially functional**. Evidence: **source-verified**.

## Scope
`manage_storage action=prep_bin`; empty-bin threshold, bait boolean, owner-hour/cash gates, prep freshness, prepped/baited multipliers, Night shrink consumption.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | prep action present once; `bait` admitted. | source-verified |
| Reachable | registry handler checks occupancy/cash/hours. | source-verified |
| Executed | prep stamps structure; cost posted once. | source-verified |
| Effective | 180-day fresh multiplier consumed by Night shrink. | source-verified — M-42-3 |
| Observable/recoverable | `VALIDATION_ERROR` for non-empty bin in registry. | source-verified |
| Settled/durable | prep stamps persist. | source-verified — M-42-3 |
| Repeatable/economical | engine helper occupancy-blind. | source-verified — M-42-3 |

## Complete trace
- **Tool/action and schema:** `manage_storage action=prep_bin`.
- **Handler:** `tools/registry/storage.ts#prepBin` (empty check at `:440`).
- **Engine mutation:** stamps `lastBinPrepYearIndex`/`Day`/`binBaited` on structure.
- **Scheduler/Night caller:** `market-system.ts#createMarketSystem` reads multiplier at Night.
- **Persisted state/invariants:** `BIN_PREP_EMPTY_FRACTION=0.02`, `BIN_PREP_COST_CENTS=2500`.
- **Observation/alert:** storage status prep state.
- **Ledger/NAV:** one balanced posting.
- Exact symbols: src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier:276 / #BIN_PREP_COST_CENTS:259; src/farmbench/tools/registry/storage.ts:440.

## Positive path
Prep an empty baited bin; assert fresh multiplier and one charge.

## Negative / guard path
Prep a partly filled bin directly through the engine helper; assert refusal (currently unguarded: M-42-3).

## Findings raised in this stage
M-42-3 (Medium).

## Evidence caveat
Source-only at commit `b22a8a34`; runtime **not re-probed**. Persona: seed `--seed 1` (recorded, not executed), `standard` rulesetId, default opening, 365 days (1460 ticks).

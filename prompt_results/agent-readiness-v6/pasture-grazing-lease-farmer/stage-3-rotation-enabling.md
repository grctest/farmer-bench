# Stage 3 — Rotation and enabling

Persona question: how does a leased field become grazable, and do rest, residual, fence, water and capacity gates hold with exact aliases?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `assign_pasture`, `manage_pasture action=assign`, `establish_paddock`, `rotate_pasture`, `graze_paddock`, `fence_check`, `heat_paddock_water`, `check_rotation` |
| Reachable | Pass | requires a materialized pasture field; paddocks come from the opening scenario or the public `establish_paddock` tool (`housing.ts:1053-1113`) |
| Executed | Pass (source-verified) | handlers call `checkRotation`, `grazePaddock`, `restPaddockGrowth` |
| Effective | Pass (source-verified) | fence/water/rest gates refuse; grazing debits forage and resets rest |
| Observable/recoverable | Pass | rejection codes name the enabling tool |
| Settled/durable | Partial | paddock mutation persisted; year boundary not probed |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `assign_pasture` (`housing.ts:1144`), `manage_pasture` (`field-work.ts:1481`), `rotate_pasture` (`housing.ts:1027`), `graze_paddock` (`:1119`), `fence_check` (`:1015`), `heat_paddock_water` (`:1132`), `check_rotation` (`:1040`).
- **Registration/availability:** one entry each.
- **Handler:** `graze_paddock`/`rotate_pasture` resolve destination, check fence, move herd if `housingId`, then `checkRotation` and `grazePaddock` (`housing.ts:583-655`).
- **Engine mutation:** `checkRotation` (`grazing.ts:449`) refuses fence down, frozen water ≥0.5, rest < 21 days; `grazePaddock` (`:243`) reduces `forageKgHa`, lowers `residualCm` (floor 2), resets `restDays`, raises parasite load, and degrades ceiling when `residualCm < RESIDUAL_MIN_CM` (8).
- **Scheduler/Night caller:** `advancePaddocksNight` (`grazing.ts:379`) increments rest and regrows in season.
- **Persisted state/invariants:** `validatePaddockState` (`housing.ts:359`); destination undefined is guarded (`housing.ts:585-591`).
- **Observation/alert:** rotation refusal messages name `fence_check`/`heat_paddock_water` style remedies; `check_rotation` mirrors the same predicate.
- **Ledger/NAV:** paddock water heating and fence repair post through their own tools.
- **Source symbols:** `checkRotation`, `grazePaddock`, `advancePaddocksNight`, `fence_check`, `heat_paddock_water`.
- **Evidence class:** source-verified.

## Notes

A public paddock-creation tool **does** exist: `establish_paddock` (`tools/registry/housing.ts:1053-1113`) establishes a validated paddock from caller acres/forage, capped at 64 paddocks with `RECORD_CAP_EXCEEDED` (`engine/housing.ts:441-480`); paddocks also come from the opening scenario. Prior F3 (65th paddock TypeError) was not reproduced - the tool path returns `RECORD_CAP_EXCEEDED` instead of throwing. The free caller-priced forage this tool creates is NEW-01 in `findings-and-fixes.md`.

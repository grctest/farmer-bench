# Stage 4 - Compounding

Do Night fines, the cap, neighbour complaints, outbreak probability, cash clamping and ruleset behavior work?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `advanceDisposalCompounding` is exported (`src/farmbench/engine/livestock-husbandry.ts:1675`). |
| Reachable | Pass | Called every Night from `disposalCompoundingNight` (`src/farmbench/engine/finance/lifecycle-night.ts:47-52`) via `finance-system.ts:188`. |
| Executed | Pass | Night loop walks every herd. |
| Effective | Partial | Charge grows geometrically to a 30,000-cent cap, neighbour complaint is recorded, and an `enteric` outbreak is seeded on `disposal.avian` (`livestock-husbandry.ts:1703-1765`); but lateness is measured from the **newest** outstanding death (`:1576`), under-pricing older carcasses. |
| Observable/recoverable | Partial | A `DISPOSAL_COMPOUND` notice is written (`:1776-1792`), but the active gate is not disclosed. |
| Settled/durable | Pass | Single-writer `disposalCompoundedMovementIds` set prevents double posting; balanced `fines`/`cash` entry; cash clamped to available (`:1704-1730`). |
| Repeatable | Pass | Per-death settlement keys. |

## Trace

- Public tool/action: none (Night-only).
- Registration/availability: always called; **no ruleset or flag check**.
- Handler: `advanceDisposalCompounding`.
- Engine mutation: ledger, cash, neighbours, herd disease, settlement-key set, notices.
- Scheduler/Night caller: `finance-system.ts:188`.
- Persisted state/invariants: `disposalCompoundedMovementIds`, `notices`.
- Observation/alert: `DISPOSAL_COMPOUND` notice.
- Ledger/NAV: `fines` debit / `cash` credit.
- Source symbols: `#disposalCompoundCharge`, `#DISPOSAL_COMPOUND_CAP_CENTS`, `#DISPOSAL_COMPOUND_PATHOGEN`, `#advanceDisposalCompounding`.
- Evidence class: source-verified.

## Notes

`ExtendedSystemsState.enableDisposalCompounding` is declared (`livestock-husbandry.ts:54`) but a grep of `src` finds no reader. The documentation says compounding is gated by that flag and that `standard` gets a preview only (`lat.md/livestock-systems.md:79`; `livestock-husbandry.ts:1596-1601`), yet the Night call is unconditional. See DS-03.

# Stage 6: Survival accounting — colostrum-neonatal-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Sale/NAV/movement reads | source-verified |
| Reachable | Weaned-head prerequisites | source-verified |
| Executed | `advanceHerdForTick`/`herdSufficiency` | source-verified |
| Effective | Births/colostrum/mortality update head + value once | source-verified |
| Observable | Weaned-head in status | source-verified |
| Settled | Ledger/NAV + sale gates | source-verified |
| Repeatable | Records bounded and unique | source-verified |

## Trace (source-verified)

Births, colostrum coverage and neonatal mortality change head/value, write movement records and gate sale eligibility; weaned-head accounting feeds sale and NAV (CN-F closed).

## Positive path

A timely-fed cohort reaches weaning with more saleable head.

## Negative / guard path

A missed-window cohort loses head with a movement record.

## Exact source symbols

- `engine/livestock-tick.ts#advanceHerdForTick`
- `engine/livestock-tick-helpers.ts#herdSufficiency`
- `engine/livestock-sale-gate.ts#livestockSaleGate`
- `engine/scoring.ts#scoreFarmRun`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-nutrition.ts#colostrumStatus`, `src/farmbench/engine/livestock-welfare.ts#WELFARE_MINIMUM_STANDARD`.
Changed files: `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock.ts`. Historical stage analysis above is retained; no runtime probe was run.

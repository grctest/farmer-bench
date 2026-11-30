# Stage 5: Mortality — body-condition-reserve-farmer

## Stage verdict

Fully functional

## Scope and gates

| Gate | Current status | Evidence class |
|---|---|---|
| Exposed | Mortality from Night sufficiency | source-verified |
| Reachable | Shortage tiers, herd detail | source-verified |
| Executed | `dailyMortality`/`settleMortality` in `advanceHerdForTick` | source-verified |
| Effective | Head loss + movement records + value removal | source-verified |
| Observable | Loss notices | source-verified |
| Settled | Ledger/NAV impact | source-verified |
| Repeatable | Unique records | source-verified |

## Trace (source-verified)

Shortage mortality is derived from Night sufficiency, removes head/asset value, writes movement records and blocks sale eligibility; timely top-ups change survival on the next tick.

## Positive path

A topped-up herd avoids the mortality tier.

## Negative / guard path

A neglected herd loses head once with a movement record.

## Exact source symbols

- `engine/livestock-reserves.ts#dailyMortality`
- `engine/livestock-tick-helpers.ts#settleMortality`
- `engine/livestock-tick.ts#advanceHerdForTick`
- `engine/livestock.ts#updateLivestock`

## Stage finding

- None.

## Evidence labels

All claims above are **source-verified** from a direct current-source read. No **runtime-probed** claim is made; no fixed-seed dispatcher probe was authorized.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Fully functional by source** — no still-open finding in `findings-and-fixes.md` maps to this stage. Implementation context: New/relevant symbols: `src/farmbench/engine/livestock-constants.ts#WELFARE_MINIMUM_STANDARD`, `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`.
Changed files: `src/farmbench/engine/livestock-welfare.ts`, `src/farmbench/engine/livestock-nutrition.ts`, `src/farmbench/engine/livestock-constants.ts`, `src/farmbench/tools/livestock/registry-livestock-depth.ts`. Historical stage analysis above is retained; no runtime probe was run.

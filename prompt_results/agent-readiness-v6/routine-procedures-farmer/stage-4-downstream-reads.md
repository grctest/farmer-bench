# Stage 4 — Downstream reads

## Stage verdict: Not functional

Procedure records and the published `husbandryProcedureScore` are not consumed by welfare, health, sale gates or observation; only the invariant reads the record array.

## Scope

Verify procedure records and scores actually feed welfare, health, sale gates or observations; distinguish live consumers from published helpers.

## Evidence chain

| Gate | Finding | Evidence |
|---|---|---|
| Registry entry + phase | `get_welfare_report`, `get_herd_status`, `sell_product`, `send_to_processing` | source-verified |
| Provider schema/fallback/aliases | standard product/head aliases | source-verified |
| Dispatcher validation | sale gate in `livestockSaleGate` | source-verified |
| Handler | procedure handler writes `herd.procedures` and applies a direct `healthPct` welfare delta (routine-husbandry.ts:266-282) | source-verified |
| Engine | `husbandryProcedureScore` (routine-husbandry.ts:138-147) has no caller outside its definition; repository search finds no `procedures` read in welfare/observation/sale/health | source-verified |
| Welfare | `welfareIndex`/`welfarePremiumMultiplier` (livestock-welfare.ts) read care/health/density, not procedures | source-verified |
| Observation | `observe-views.ts`/`observe-alerts.ts` contain no `procedures` reference | source-verified |
| Persisted state/invariants | `invariants-extra.ts:401` validates the record array only | source-verified |
| Ledger/NAV/scoring | no scoring path reads procedure records | source-verified |

## Positive path

At execution time a clean procedure nudges `healthPct` upward, which indirectly reaches welfare; this is the only live downstream effect.

## Negative/guard path

A perfect 20-record procedure history produces the same welfare score, sale eligibility and observation as an empty history at equal health/care state.

## Findings

- **RP-01 (High):** fold `src/farmbench/engine/routine-husbandry.ts#husbandryProcedureScore` into `src/farmbench/engine/livestock-welfare.ts#welfareIndex` and the sale multiplier in `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate`, and publish the score in `src/farmbench/engine/observe.ts#buildObservation`. This is the persona's defining capability and is currently dead.

Source label: source-verified throughout. No runtime probe was run.

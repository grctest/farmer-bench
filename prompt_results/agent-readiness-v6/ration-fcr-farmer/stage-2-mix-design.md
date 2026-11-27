# Stage 2 — Mix design (ration and FCR farmer)

**Stage verdict: Fully functional (technical).** Input lots, TMR mixing and feed actions are registered with the livestock-only gate; rations are scored from persisted components, and every declared component is backed by a real kg lot. No runtime probe; source-verified.

**Recorded context (not probed):** seed `1` example, `standard` ruleset, horizon 365 days.

## Evidence matrix

| Public tool/action | Exact schema / aliases | Registration & availability | Handler → engine mutation | Night / settlement | Observation / recovery | Evidence class & source |
|---|---|---|---|---|---|---|
| `order_input` | product id, quantity | `inputsToolEntries` `src/farmbench/tools/registry/inputs.ts` | catalog-priced lot with `dueDay`/`etaTick` | Night delivery | `NEEDS_INPUT_DELIVERY` | source-verified |
| `mix_tmr` | components, quantityKg | `inputsToolEntries`; `LIVESTOCK_ONLY_TOOLS` gate in `registry.ts:708` | creates `tmr-ration` lot from >=2 feed lots (`TMR_COMPONENTS`) | — | — | source-verified |
| `manage_livestock action=feed` | `components`, `rationId`, `quantityKg`, `phase`, `transitionDays`, `bunkCmPerHead` | `manageLivestock` `src/farmbench/tools/livestock/registry-livestock.ts` | `evaluateRation` at :497; sequential lot debits :588-660; `consumedComponents` :751 | Night gain/health via `herdDiscipline` | `INSUFFICIENT_INVENTORY` | source-verified |

## Complete trace

The feed handler builds `rationComponents` from a persisted TMR mix when present, otherwise from the declared components plus the source lot. It validates each component exists as a kg lot, splits `quantityKg` into integer shares with remainder distributed, and refuses the whole call if any component lot cannot cover its share. Value is removed proportionally from each lot and recorded in `componentLots` with `valueCents`, so a caller cannot claim a complete ration by consuming one lot (RF-01 closed). `evaluateRation` is also consumed by `herdDiscipline` (`src/farmbench/engine/livestock-husbandry.ts:290`), so completeness is a production variable, not only a response field.

## Findings raised in this stage

- None. RF-01 closed.

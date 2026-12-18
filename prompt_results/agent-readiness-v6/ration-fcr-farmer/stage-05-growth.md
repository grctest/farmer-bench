# Stage 5 — Growth

Persona question: does `manage_livestock action=growth_curve` agree with persisted weight/condition/reserve changes after `advanceHerdForTick` and `advanceHerdDetail`, and do feed-for-gain, phase gain, heat and condition math affect production/sale value rather than staying advisory?

## Evidence matrix

| Gate | Result | Evidence class | Source |
|---|---|---|---|
| Exposed | Pass | source-verified | `manage_livestock action=growth_curve` advertised in `livestock.ts#livestockToolEntries` L97; dispatched to `manageLivestockDepth` (`lat.md/tool-plumbing.md#Livestock action tables`). |
| Reachable | Pass | source-verified | `manage_livestock` gated on livestock domain; opening herd present. |
| Executed | Pass | source-verified | `advanceHerdForTick` (`livestock-tick.ts#advanceHerdForTick`) called on Night; `advanceHerdDetail` (`livestock-detail-tick.ts#advanceHerdDetail`) for `individual` detail via `resolveLivestockDetail`. |
| Effective | Pass | source-verified | `finalizeHerdTick` computes `gainKg = min(feedGainKg, cohortGrowthPotentialKg) × discipline.gainMultiplier` and writes `avgWeightKg` capped by species cap (tick.ts L549-563). Feed gain uses `calibratedFeedConversionRatio` via `growthRatio` (L1525-1529). `conditionDrift` (livestock-reserves.ts L136) is applied in `updateLivestock` (livestock.ts L303-313). |
| Observable / recoverable | Pass | source-verified | `growth_curve` read and `herdDecisionProjection.nutrition.conditionScore`/`readyForMarket` (observe-alerts.ts L4224-4231); `dailyOutput` explicitly advisory (`settlementInput:false`, L4237). |
| Settled / durable | Pass | source-verified | Book value follows head/weight via `settleHerdBookValue`/`removeHeadAndValue` (livestock.ts L374-389; `livestock-value.ts#removeHeadAndValue`). Sales price state-derived (stage 7). |
| Repeatable / economical | Pass | source-verified | Deterministic per tick; detail caps bound payloads (`FULL_INDIVIDUAL_TABLE_CAP 2500`, `SENTINEL_SAMPLE_CAP 250`, `ANIMAL_IDS_PER_OP_CAP 100` — lat.md/livestock.md#Detail levels). |

## Advisory vs live split (explicitly checked)

| Symbol | Live or advisory | Evidence |
|---|---|---|
| `calibrated-livestock.ts#feedForGainKg` (L282) | **Advisory** — no caller outside its definition (grep: only L282). | source-verified |
| `calibrated-livestock.ts#calibratedFeedConversionRatio` (L270) | **Live** — `livestock-tick.ts` L1525-1529 supplies the tick `growthRatio`; also `livestock-health.ts#cohortStatus` L397. | source-verified |
| `calibrated-livestock.ts#survivorsAfterDays` (L292) | **Advisory** — planning projection, not the `settleMortality` authority (lat.md/livestock.md#Herds). | source-verified |
| `livestock-growth.ts#SPECIES_GROWTH_CURVES`/`#weightAtAgeKg` (L179) | **Live** — used in `finalizeHerdTick` (tick.ts L548), cull/auction pricing (`animal-care.ts` L1236, `registry-livestock-followups.ts` L1534), sale gate (livestock-sale-gate.ts L712). | source-verified |
| `livestock-growth.ts#advanceReproduction` | **Advisory** one-step projection — live breeding is `advanceHerdGestation`/`advanceReproductionNight` (lat.md/livestock.md#Detail levels). | source-verified |
| `herdDecisionProjection.dailyOutput` (`enterpriseDailyOutput`) | **Advisory** — `dailyOutputSettlementInput: false` (observe-alerts.ts L4237). | source-verified |

## Full trace

- **Public tool/action + schema:** `manage_livestock action=growth_curve` (feed-efficiency agent's forecast read).
- **Registration/availability predicate:** `livestockToolEntries` 81; depth handler owns growth_curve.
- **Handler:** `manageLivestockDepth` (`registry-livestock-depth.ts#manageLivestockDepth`).
- **Engine mutation:** `advanceHerdForTick` aggregates dam/neonatal loss, density mortality, disease health effects and thermal stress into `HerdState`; `advanceHerdDetail` materializes per-head SEIR and growth (`livestock-cohorts.ts#advanceAnimalsGrowth`, quarter-day precision per lat.md/livestock-systems.md#Nutrition and growth).
- **Scheduler/Night caller:** Night phase of the 4-phase clock; `tick.ts#advanceTickSystem` calls livestock after agronomy (lat.md/simulation.md, CHANGELOG "canonical agronomy-before-livestock tick order" L184).
- **Persisted state/invariants:** `avgWeightKg`, `conditionScore`, `healthPct`, `feedReserveKg/ValueCents`, `productUnits`, `valueCents`; `assertStateInvariants` at tick.ts L117.
- **Observation/alert:** `get_herd_status detail`, `growth_curve`, `herdDecisionProjection.nutrition`.
- **Ledger/NAV settlement:** weight/condition feed into sale value through state-derived product/live pricing; `computeNav` livestock bucket at par (holding) / 0.85 (forced).
- **Exact source symbols:** `livestock-tick.ts#advanceHerdForTick`/`#finalizeHerdTick`/`#thermalReserveForHerd`, `livestock-detail-tick.ts#advanceHerdDetail`, `livestock-husbandry.ts#herdDiscipline`, `calibrated-livestock.ts#calibratedFeedConversionRatio`/`#feedForGainKg`, `livestock-growth.ts#weightAtAgeKg`/`#SPECIES_GROWTH_CURVES`, `livestock-reserves.ts#conditionDrift`, `livestock.ts#updateLivestock`/`#settleHerdBookValue`.

**Stage verdict: fully functional** — feed-for-gain, phase, heat and condition math are live settlement inputs; the named reference helpers that are advisory are correctly labeled and have no live mutation caller. **Evidence class: source-verified**; runtime not re-probed.

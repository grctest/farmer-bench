# Gate 4 - Propagating

**Verdict: PASS WITH CAVEATS**

Alerts and projections name the entity they are attached to, and the fan-in is broad and live. One coupling path - the species-wide residue gate on product sales - is not pre-disclosed on every herd it can refuse (OBS-11).

## Chain under test

A treated herd of one species. The persisted withdrawal clock is herd-local, but `matchingWithdrawalActive` widens the product-sale refusal to every herd of the same species when the lot has no lineage. The alert fan-out is per herd.

## Trace tuple

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | `sell_product`, `send_to_processing`, `manage_livestock` (sale verbs) | committed-artifact (action tables); registry source-verified |
| Registration/availability predicate | `sell_product` is in `LIVESTOCK_ONLY_TOOLS` but also admitted for processed/value-added inventory (`registry.ts:1041-1078`) | source-verified |
| Handler | `src/farmbench/tools/livestock/registry-livestock-sales.ts#sellLivestockProduct` (documented) and `src/farmbench/tools/registry/markets.ts` processing outlet | committed-artifact; gate call sites source-verified |
| Engine mutation | Sale removes head/value once via `src/farmbench/engine/livestock-value.ts#removeHeadAndValue` after the gate | committed-artifact (`lat.md/scoring.md#Settlement trust boundaries`) |
| Scheduler/Night caller | Scheduled product pickup and Night market settlement reuse the same gates (`src/farmbench/engine/market-system.ts:1612`) | source-verified (call site) |
| Persisted state | Per-herd `treatments[]`; per-lot lineage (`sourceHerdIds`) and product id | source-verified (`food-safety.ts:97-119`) |
| Observation/alert | `withdrawal:<herdId>` for the treated herd only (`observe-alerts.ts:3171-3175`); `herdDecisionProjection.withdrawal` reads the same herd; no alert is emitted for an untreated species-mate that the gate can still refuse | source-verified |
| Recovery action | `get_herd_status` on the treated herd; the refusal itself names its gate code | source-verified (read path) |
| Buyer/disposal gate | `src/farmbench/engine/food-safety.ts#matchingWithdrawalActive` -> `#herdWithdrawalActive`; consumed at `registry-livestock-sales.ts:777`, `markets.ts:1049`, `value-added-processing.ts:502,656,941` | source-verified |
| Ledger/NAV settlement | Refusal returns before cash or inventory moves; no double settlement | source-verified (gate ordering per call sites) / committed-artifact |
| Exact source symbols | `matchingWithdrawalActive`, `matchingResidueHerds`, `herdWithdrawalActive`, `lotWithdrawalClock`, `domainObservationAlerts`, `herdDecisionProjection` | source-verified |
| Evidence class | source-verified for the gate and alert derivation; committed-artifact for handler internals | - |

## Proof

- The alert fan-in in `src/farmbench/engine/observe-views.ts:5036-5106` collects live domain builders (haul, reserve, farm plan, contractor, till, strip trial, fish refusal, forage safety, flower cooler, apiary storage, deep compaction, herd health, incident, perennial, beneficial, security, intercrop, species chores, imagery, reproduction, land enterprise, sprayer hygiene, standing duty, forage, consultation, manure, poultry, apiary, predation, work window, greenhouse, water ops, shop, market rhythm, harvest logistics, herd work, value-added, postharvest, weed, pest, pest forecast, soil amendments, automation condition, generator reserve, enterprise, community and environmental readiness), then merges by id. None of these is a fixture-only helper at the call site.
- `matchingResidueHerds` uses the lot's source herd ids when present and only falls back to the species list when lineage is absent (`food-safety.ts:74-95`), so the species-wide refusal is a traceability fallback, not a hidden universal rule.
- Field, herd, notice and opportunity records each carry their own ids, and `buildObservation` keeps projection ids disjoint from persisted deadline ids by throwing on overlap (`observe.ts:4308-4329`).

## Gaps

- **OBS-11 (Low)** - an untreated herd of the same species can be refused a product sale (`WITHDRAWAL_ACTIVE`) with no corresponding withdrawal alert on that herd, because the observation alert is derived per herd while the gate is species-wide when the lot has no lineage. The refusal is safe (it fails closed) but the agent sees the cause only after trying. Fix and regressions are in `findings-and-fixes.md`.

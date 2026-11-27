# Stage 3: Economic threshold floor

## Auditor stance

Persona recorded for this entity: seed `farmbench-audit-049-goose` (analysis seed only, not executed), ruleset `standard`, opening scenario = planted host crop with positive cash and no existing wildlife seam, horizon = 365 days / M-A-E-N phases. The animal is treated as pressure and damage state, not a strategy.

**Stage verdict: Partially functional.** Evidence class for all rows below: source-verified unless noted. Runtime behavior was not re-probed.

## Evidence matrix

| Claim | Source symbol | Evidence class | Result |
|---|---|---|---|
| Shared helper | economicThresholdPressure (pests.ts:642-679) | source-verified | cost / (crop value x max loss pct x efficacy), clamped to [0,1], returns 1 when preventable <= 0 |
| Live damage floor | wildlifeFieldFactor (wildlife.ts:445-456) | source-verified | uses 10-day exposure (WILDLIFE_LOSS_EXPOSURE_DAYS :386) and cheapest control (repellent); `goose` floor ~= 0.079 |
| Tool-disclosed threshold | wildlifeTreatmentDecision (wildlife.ts:301-349) | source-verified | uses 90/120-day exposure (:319-331); `goose` thresholds: repellent 0.024 / bird_netting 0.049 |
| Below-threshold purchase | installWildlifeControl (wildlife.ts:562-565,607-609) | source-verified | payback enforced ONLY when options.requireEconomicPayback === true |
| Dispatcher opt-in | tools/registry/wildlife.ts:117-122 | source-verified | handler calls installWildlifeControl without the flag -> advisory by default |


## Complete trace (all gates, source-verified)

| Gate | Evidence |
|---|---|
| Exposed | `wildlifeToolEntries` (src/farmbench/tools/registry/wildlife.ts:24) declares exactly three entries: `scout_wildlife` (order 91.1, domain `field_work`, phase `M/A/E`, action `scout_wildlife`), `install_wildlife_control` (91.2, `field_work`, `M/A/E`), `get_wildlife_status` (91.3, `field_work`, phase `*`, `readOnly`). Imported at src/farmbench/tools/registry.ts:99 and spread at :147; `TOOL_REGISTRY` (:578) sorts and asserts unique names (:635-644). `providerVisibleTools` (:736) hides only `placeholder === true`; none of the three are placeholders. `exportToolSchemas` (:802) publishes their schemas. No duplicate or shadow registration found. |
| Reachable | `availableToolsForState` (src/farmbench/tools/registry.ts:714) filters by phase then `available`/`prerequisite` and the `LIVESTOCK_ONLY_TOOLS` set (:701); the wildlife tools declare none of these, so `scout_wildlife`/`install_wildlife_control` are callable in M/A/E and `get_wildlife_status` in all phases. Aliases `noiseMultiplier`/`noise_multiplier` are declared at src/farmbench/tools/input-schema-fallbacks.ts:95-96; `normalizeToolArgKeys` is src/farmbench/tools/registry-types.ts:325. Only real prerequisites are cash for the two paid tools and a valid field id. |
| Executed | Dispatcher path src/farmbench/runner/dispatcher.ts:832 (`invokeTool`), :857 (`invokeToolInternal`), :915 (`invokeToolCore`); argument validation src/farmbench/runner/tool-validation.ts:39. Handlers are inline in src/farmbench/tools/registry/wildlife.ts:34 (scout), :110 (install), :149 (status) and call engine functions directly — no work orders or Night calls are needed for install/scout. |
| Effective | Scout mutates `field.wildlife.observations` via `recordWildlifeObservation` (wildlife.ts:668) and posts a debit `crop_protection`/credit `cash` entry (:73-85). Install mutates `field.wildlife.controls` and posts a debit/credit pair (wildlife.ts:619-651). Damage reaches persisted crop state through `wildlifeFieldFactor` (wildlife.ts:430) -> `fieldPestQuality(..., wildlifeFactor, ...)` (agronomy.ts:571,589-590,1171) -> `advanceFieldCrop({ pestQuality: pestQ })` (agronomy.ts:1516) -> phenology quality accumulation (phenology.ts:788-904). |
| Observable/recoverable | `get_wildlife_status` (registry/wildlife.ts:149) publishes observed pressure, age, staleness, last values and each control's efficacy/threshold/net benefit. `wildlifeAlerts` (wildlife.ts:710) emits species, pressure, severity and an enabling tool; top-level catalogue is at observe.ts:550-561 and :597. Rejections are specific codes: `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `BELOW_ECONOMIC_THRESHOLD` (only when the caller opts in). |
| Settled/durable | Both paid tools use `postLedgerEntry` (ledger.ts) and derive `finance.cashCents` from `accountBalanceCents(ledger,'cash')`. `field.wildlife` is a persisted seam (field-state.ts:223, 345-363). `src/farmbench/engine/tick.ts` contains no wildlife-specific mutation, so no tick path was found that clears the seam (source-verified non-interference); runtime survival across a tick was NOT probed. |
| Repeatable/economical | Pressure is seeded by `rngPhaseCoordinate(...,'wildlife',...)` and `uniform(seed,'wildlife',day,phase,index)` (wildlife.ts:203-221); controls decay by day (`:262-281`). Repeat-season determinism follows from source; a fixed-seed 365-day run was NOT executed (no operator authorization). |
| Evidence class | Every statement above is **source-verified** by direct file read. **No runtime probe was run.** Earlier audit folders are **historical** and were not used to establish status. |

## Findings that apply to this stage

See `findings-and-fixes.md` for IDs, exact fixes and regression scenarios; stage-local items are listed below.


## Stage-specific trace

The agent-visible threshold (get_wildlife_status and install result data) uses a different exposure horizon than the floor applied to damage. For `goose` the damage path skips days where pressure < 0.079; the tool reports repellent 0.024 / bird_netting 0.049. A below-threshold sighting never auto-purchases a control (no dispatcher auto-buy path found), but it also does not block an agent-initiated purchase.

## Stage findings and fixes

- WLD-goose-04 (Medium): two divergent thresholds. Fix: make wildlifeFieldFactor call wildlifeTreatmentDecision (or share one exposure constant) so disclosed and applied floors agree; regression below/above 0.079.
- WLD-goose-05 (High): payback gate advisory-only in the public tool. Fix: pass requireEconomicPayback true from src/farmbench/tools/registry/wildlife.ts:117-122 (or expose an explicit enforcePayback argument) and return BELOW_ECONOMIC_THRESHOLD.

## Positive / negative regression scenarios

- Positive: a planted host field with the published seed yields the expected species-pressure and control behavior recorded above.
- Negative: an unplanted or non-host field returns wildlife factor 1 and an all-zero observation; a blocked install leaves cash and ledger unchanged.
- Probe status: **not run** (no public-dispatcher authorization); all conclusions are source-derived.

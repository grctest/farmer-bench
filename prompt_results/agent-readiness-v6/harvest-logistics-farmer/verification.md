# Verification

**Persona:** harvest-operations coordinator · **Run record:** seed = not run (source-only; no dispatcher probe authorized) · rulesetId = `realism_v1` · opening scenario = `standard` · horizon = 365 days (1,460 ticks) · committed-artifact record: seeds `1`/`2`/`3`, 365 days, `docs/reference/scripted-year-baseline.json`.

## Method and constraints

This was a source-only audit in `/workspace/farmer-bench` under the operator constraints:

- No test, full check chain or live model provider was run.
- No dispatcher probe was authorized, so no fixed-seed public-dispatcher run was executed.
- No source, test, catalog, configuration or `lat.md/` file was modified.
- `plans/` and `deferred/` were not read.

Evidence classes used: **source-verified** (direct reads and greps of current source), **committed-artifact** (`docs/reference/tools/*.json`, `docs/reference/scripted-year-baseline.json`), **historical** (the prompt's prior V33 ids, each re-derived). **runtime-probed**: none.

## Reading completed

- All non-test Markdown directly under `lat.md/` (59 files), plus root `README.md` and `CHANGELOG.md`.
- Current source around the persona loop: `engine/harvest-logistics.ts`, `tools/registry/harvest-logistics.ts`, `tools/registry/machinery/hire-contractor.ts`, `engine/contractor-capacity.ts`, `engine/coop-system.ts` (contractor settlement/forfeiture), `engine/reputation.ts`, `tools/registry/community.ts`, `tools/registry/machinery.ts`, `tools/registry-work-order-harvest.ts`, `engine/crop-completion.ts`, `engine/crop-completion-harvest.ts`, `engine/harvest.ts`, `engine/harvest-summary.ts`, `engine/state/field-state.ts`, `engine/state/invariants-extra.ts`, `engine/state/invariants.ts`, `engine/observe-views.ts`, `engine/scheduler/capacity.ts`, `engine/labor-system.ts`, `tools/registry.ts`, `tools/input-schema-fallbacks.ts`, `tools/registry-types.ts`, `runner/tool-validation.ts`.

## Evidence-producing checks

| Check | Result | Used for |
| --- | --- | --- |
| `grep -rn "strawFate"` over `src/farmbench` | only `state/field-state.ts` (declaration), `engine/harvest-logistics.ts` (writer), `engine/observe-views.ts` (display) | HLF-03, HLF-12 |
| `grep -rn "starvationRisk"` over `src/farmbench` | only `harvest-logistics.ts`, `observe-views.ts` (alert fan-in) and the invariant bounds | HLF-02 |
| `grep -rn "harvestLogistics"` | registry, tool entry, engine, observation, invariants; no scheduler/capacity caller | HLF-02, stage 1 |
| `grep -rn "settleDueContractorBookings"` | one Night caller: `engine/labor-system.ts#runNightDomainPasses` | stage 6 |
| `grep -rn "handHarvest"` | `scheduler/capacity.ts`, `crop-completion.ts`, `crop-zone-commit.ts`, `registry-work-order-harvest.ts`, `harvest-logistics.ts` | HLF-06, V33-02 re-check |
| `docs/reference/tools/field-work-17.json` `manage_harvest` inputSchema | no `orderId`, `startDay`, `days`, `acres`; has `cart_id`, `cartCapacityBu`, `crew_id`, `crop_id`, `field_id`, `fate` | HLF-04 |
| `docs/reference/tools/*.json` for the five orientation tools | exact provider property lists recorded in stage 1 | stage 1 |
| Static re-implementation of `argWords` + `mutationToolArgKeys` over the `manage_harvest` description | `orderId`, `startDay`, `days`, `acres` fail the word match; `cartId`, `crewId`, `fieldId`, `cropId`, `fate`, `cartCapacityBu` pass | HLF-04 |
| `docs/reference/scripted-year-baseline.json` seeds 1/2/3 | `profitable: false`, profit −23,045,970 / −27,508,202 / −16,597,981 cents | stage 7 (context only) |

No tests were run; the two source-derived claims that would normally be pinned by tests (HLF-04 schema parity and HLF-01 duplicate lot ids) are stated with the exact source chain and proposed regression scenarios instead.

## Artifact record

The only seed-bearing evidence consulted is the committed reference artifact: seeds `1`, `2`, `3`, ruleset `realism_v1`, opening scenario `standard`, 365 days, driver `scripted_farm_year`. It is not a harvest-logistics persona run and does not establish persona profitability.

## Could not be verified

- Runtime behaviour of any tool call, including whether a full 365-day persona run reaches terminal state without harness faults.
- Persona profitability, or any comparison against the reference farm.
- Whether the grid/Night close, ledger, inventory and NAV invariants survive a coordinated harvest year end-to-end.
- A second full harvest cycle end-to-end (source-level blockers for it are recorded in HLF-01, HLF-05 and HLF-09).

## Claim-to-evidence self-check

| Headline claim | Evidence |
| --- | --- |
| Cart starvation is alert-only | `assignGrainCart`, `harvestLogisticsAlerts`, grep of `starvationRisk` |
| Straw fate is unconsumed | `setStrawFate`, `FieldState.strawFate`, `observe-views.ts`, grep |
| Crew booking gates hand harvest | `handHarvestCrewCovers` call in `createHarvestWorkOrder` (V33-02 re-verified) |
| Crew records are year-blind/lifetime-capped | `CustomCrewBooking` shape, overlap loop, `MAX_CUSTOM_CREWS`, `handHarvestCrewCovers` |
| Crew coverage ignores acres | `handHarvestLabourRequirementForCrop`, `handHarvestCrewCovers` |
| Exported schema omits four args | committed `field-work-17.json` + `mutationToolArgKeys` |
| Contractor bookings settle at Night | `runNightDomainPasses` → `settleDueContractorBookings` |
| Next-year capacity is not debited | `bookedCrewDaysForWeek` year filter |
| Immediate contractor harvest can duplicate lot ids | literal `WO-CONTRACTOR-HARVEST`, `L-${order.id}`, unique-id invariant |
| Flower labour is charged twice | `bookCustomCrew` cost + `applyFlowerHarvestCompletion` cut labour |

## Deliverables

- `README.md` — index and overall verdict.
- `01-orientation.md` … `07-profit.md` — one document per section-3 stage, each with an evidence matrix and the complete trace.
- `findings-and-fixes.md` — HLF-01 … HLF-15 with fixes and positive/negative regression scenarios.
- `verification.md` — this file.

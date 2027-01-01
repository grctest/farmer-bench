# Verification

Re-derived on 2026-12-28 against the current `src/` and `lat.md/` tree. Evidence classes:

- `source-verified` — file/symbol present and code read in this pass.
- `runtime-probed` — executed via `invokeTool` (dispatcher) or a direct engine call against seed `1`.
- `pure-probe` — output of an exported engine helper invoked with synthetic inputs (`projectResistanceTrajectory`, `checkApplicationLabel`, `driftComplaintRisk`, `recordNeighbourComplaint`, `certifiedRateMultiplier`, `heatInjuryFactor`, `buyPPE` / `ppeHazardFactor`).

## Source symbol anchors (33/33 resolved)

All prompt-cited source paths exist and every cited symbol occurs in its file. `manage_sprayer` and `spray_field` are tool-name entries rather than exports; the hook functions themselves (`manage_sprayer` handler array entry / `sprayFieldEntry`) are internal to the registry.

| Anchor | Occurrences in file |
|---|---|
| `src/farmbench/engine/pests.ts#projectResistanceTrajectory` | 1 |
| `src/farmbench/engine/pests.ts#pestTreatmentDecision` | 3 |
| `src/farmbench/engine/pests.ts#economicThresholdPressure` | 2 |
| `src/farmbench/engine/pests.ts#diseaseInfectionPressure` | 2 |
| `src/farmbench/engine/application-constraints.ts#resistanceFactorAfterSpray` | 1 |
| `src/farmbench/engine/application-constraints.ts#RESISTANCE_SAME_MODE_TRIP` | 5 |
| `src/farmbench/engine/application-constraints.ts#checkApplicationLabel` | 1 |
| `src/farmbench/engine/application-constraints.ts#stageAllowed` | 3 |
| `src/farmbench/engine/application-constraints.ts#bufferMet` | 3 |
| `src/farmbench/engine/application-constraints.ts#reiUntilTickFromHours` | 1 |
| `src/farmbench/engine/sprayer-hygiene.ts#PRODUCT_MODE` | 3 |
| `src/farmbench/engine/sprayer-hygiene.ts#changeoverReason` | 5 |
| `src/farmbench/engine/sprayer-hygiene.ts#cleanSprayer` | 2 |
| `src/farmbench/engine/sprayer-hygiene.ts#disposeRinsate` | 1 |
| `src/farmbench/engine/sprayer-hygiene.ts#recordContamination` | 1 |
| `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` | 1 |
| `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor` | 2 |
| `src/farmbench/tools/registry/sprayer-hygiene.ts#manage_sprayer` | 8 (tool name) |
| `src/farmbench/tools/work-order-label-checks.ts#applySprayLabelChecks` | 1 |
| `src/farmbench/tools/work-order-label-checks.ts#checkZoneSprayBlocks` | 2 |
| `src/farmbench/tools/work-order-label-checks.ts#BLOCKING_LABEL_REASONS` | 4 |
| `src/farmbench/engine/crop-interventions.ts#applySprayDriftComplaints` | 1 |
| `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` | 1 |
| `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` | 3 |
| `src/farmbench/engine/community.ts#recordNeighbourComplaint` | 8 |
| `src/farmbench/engine/community.ts#COMMUNITY_COMPLAINT_KINDS` | 4 |
| `src/farmbench/engine/safety.ts#certifiedRateMultiplier` | 2 |
| `src/farmbench/engine/safety-system.ts#heatInjuryFactor` | 2 |
| `src/farmbench/engine/labour-compliance.ts#buyPPE` | 1 |
| `src/farmbench/engine/labour-compliance.ts#ppeHazardFactor` | 2 |
| `src/farmbench/tools/registry/field-work.ts#spray_field` | 4 (tool name) |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | 2 |
| `src/farmbench/engine/observe.ts#buildObservation` | 8 |

Cited source files (13): `application-constraints.ts`, `community.ts`, `crop-interventions.ts`, `crop-operations.ts`, `labour-compliance.ts`, `observe.ts`, `pests.ts`, `safety-system.ts`, `safety.ts`, `sprayer-hygiene.ts`, `tools/registry/field-work.ts`, `tools/registry/sprayer-hygiene.ts`, `tools/work-order-label-checks.ts` — all present.

## lat.md references

`lat.md/precision-agronomy.md`, `lat.md/compliance-trade.md`, `lat.md/crop-operations.md`, `lat.md/environmental-systems.md`, `lat.md/community-welfare.md`, `lat.md/tool-domains.md`, `lat.md/scheduler.md`, `lat.md/tools.md`, `lat.md/tool-catalog.md`, `lat.md/scoring.md` — all present and read.

## Dispatcher tool-surface probes (seed 1)

| Probe | Result | Evidence |
|---|---|---|
| `spray_field` before any `scout_field` | `ENABLING_TOOL_REQUIRED` / `SCOUT_REQUIRED` (source: `field-work-resistance.ts`) | runtime-probed |
| `spray_field` day 1 (drift risk 0.694 > 0.35) | `PRECONDITION_FAILED` / `DRIFT_RISK_EXCEEDED` | runtime-probed |
| `scout_field` then `spray_field` (no PPE, 1 L/ac) | `QUEUED` / `PPE_REQUIRED`; warnings `rainfast_not_met`, `plant_back_interval`, `under_rate`; violations `spray_rainfast`, `spray_plant_back`, `spray_label` | runtime-probed |
| `activate_work_order` on a queued order (even after `buy_ppe`) | `OK {alreadyScheduled:true}`, no machine/operator binding; order stays `queued` | runtime-probed |
| `configure_machine` + `buy_ppe` + `scout_field` + `spray_field` (day 14, unzoned field) | order becomes `active`, then `complete` after two phases | runtime-probed |
| same flow on the default zoned field (2 zones, 40 ac) | order completes; **`field.rei` undefined, `field.plantBack*` undefined, `sprayApplications` undefined, hygiene undefined, no drift complaint** | runtime-probed |
| plain `createRun` seed 1 machine set | `utility_tractor_75`, `row_crop_tractor_150`, `sprayer_pull_60ft` (no pre-configured attachment); no workers; owner `W-owner` | runtime-probed |
| `spray_field` with `machineId` + `implementId` (before `configure_machine`) | `NO_CAPABLE_EQUIPMENT`; order stays `proposed` | runtime-probed |

## Baseline test suite status (observed, not modified)

`bun test tests/unit/engine/sprayer-hygiene.test.ts tests/unit/engine/pests.test.ts tests/pest-weed-gates.test.ts tests/strict-policy-gates.test.ts` → **32 pass, 12 fail**.

- 10 failures in `tests/unit/engine/sprayer-hygiene.test.ts`: fixture registers synthetic machine `SPRAYER-1` via `registerSprayer`, which now fails because the machine id is not in the farm fleet (`register failed`).
- 3 failures in `tests/strict-policy-gates.test.ts`: `planting refuses a tight rotation under opt-in`; `a breached cutoff pauses an active strict spray order` (throws `Canonical JSON does not allow values of type undefined` in `assertStandingReloadRoundTrip`); `advisory attestation unchanged; strict uses persisted acres` (`REFUGE_SHORTFALL` expected, `OK` returned).
- `tests/unit/engine/pests.test.ts` and `tests/pest-weed-gates.test.ts` pass.

This means the repeated-use source paths are not green on the current tree; see finding F-08.

## Implementation pass verification (2026-12-31)

Commands actually run after the fixes (narrow scope, no full suite):

| Command | Result |
|---|---|
| `bun test tests/unit/engine/spray-treadmill-regression.test.ts` | **9 pass, 0 fail** (35 expect calls) |
| `bun test tests/unit/engine/sprayer-hygiene.test.ts` | **12 pass, 0 fail** |
| `bun test tests/strict-policy-gates.test.ts` | **8 pass, 0 fail** |
| `bun test tests/unit/engine/pests.test.ts tests/pest-weed-gates.test.ts` | **24 pass, 0 fail** |
| `bun test tests/unit/w2-spray.test.ts tests/unit/engine/work-orders-zones.test.ts` | 29 pass, 2 fail (pre-existing out-of-scope w2 weed/drift tests; not in this report's findings) |
| `bunx biome check <15 touched source/test files>` | exit 0 — 30 warnings (pre-existing non-null assertions in tests), no errors |
| `bun run lat check` | exit 1 — 273 pre-existing repo-wide errors from other work; none reference the edited `lat.md/community-welfare.md` section or `ownerInjuryRiskFor` |
| `bun /tmp/probe-f04.ts` | queued spray with `implementId` (no `configure_machine`) → scheduler tick activates then completes; `field.rei` set |

The four files named in the baseline red result above are now green:
`sprayer-hygiene.test.ts` 12/12, `strict-policy-gates.test.ts` 8/8,
`pests.test.ts` + `pest-weed-gates.test.ts` 24/24 (F-08).

`spray-treadmill-regression.test.ts` pins each finding end-to-end:
zoned/unzoned stamp parity and 40 L consumption (F-01/F-02), no spurious
`spray_plant_back` (F-03), queued-order promotion (F-04), `implementId` without
`configure_machine` (F-05), shared drift tolerance (F-06), cleanout water/hour
debit (F-07), owner injury hazard (F-09), and `ticketPolicy` schema acceptance
(F-10).

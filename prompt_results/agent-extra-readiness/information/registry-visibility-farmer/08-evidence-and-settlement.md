# Stage 8 — Evidence and settlement

## Question

Does information gathered through a visible info tool change a decision, not just post a notice?

## Intended contract (docs)

`lat.md/precision-agronomy.md#Scouting:9-11` says scouting reveals field truth with cost, owner hours, and bounded history. `lat.md/information-programs.md#Information, programs, and insurance:5` says better fidelity costs money or labor. `lat.md/tool-catalog.md#Info, compliance, and systems:41` describes read-only info tools. The audit lens adds: a notice-only or non-decision-changing info tool is a finding.

## What works

- **Real settlement, not a no-op.** `scout_field_visit` charges cash through `payCash` (10,000,000 → 9,997,500) and owner hours via `withInfo(addOwnerHours(...))`, appends to both the info scouting history and `field.scoutingHistory`, and returns a real `ok` envelope with a `record`, `sensorMultiplier`, `subscriptionMultiplier` (`src/farmbench/tools/registry/info-economy.ts#scout_field_visit:528-625`). `get_info_network` then shows the new scouting entry (probe: 1). `informationNetworkSnapshot` (`info-economy.ts:127-...`) is the live data source.
- **The information is consumed somewhere real.** `field.scoutingHistory` is read by `sprayThresholdBlock` (`src/farmbench/tools/registry/field-work.ts#sprayThresholdBlock:95-122`), which can refuse a spray with `BELOW_ACTION_THRESHOLD` when the latest entry's `treatment.treat === false`. This is a decision, not a notice.

## What is broken or missing for an AI agent

- **The audited tool's record lacks the field the decision reads.** Probe `probes/out-treatment.json`: the field observation written by `scout_field_visit` has keys `[day, id, pressure, source, uncertainty, yearIndex]`, `hasTreatment:false`. `toScoutingObservationState` (`src/farmbench/tools/registry/info-records.ts#toScoutingObservationState:69-80`) deliberately omits `treatment`, while `sprayThresholdBlock` only reacts when `latest.treatment` exists and `treat === false`. So the paid scouting visit changes no spray decision; the decision-relevant `treatment` flag is written only by the separate `scout_field` tool (`field-work.ts:613-621`), which is free of the cash charge.
- **`get_info_network` is purely informational.** Its data (`rumours`, `sensors`, `subscriptions`, `marketingPlan:null`, `forecastSubmissions`) is a read-only snapshot; it does not itself gate any action. That is acceptable for a status tool, but it means the "gathered information changes a decision" claim rests entirely on the scouting path above, which fails for the audited tool.
- **Adjacent advisory-only helper.** `knowledgeFlagReduction` (`engine/info-network.ts:485-491`) and `adjustedRiskRate` (`:494-505`) — the documented mechanism by which knowledge flags reduce risk — have no live production caller: they are only re-exported by `public/engine.ts:267` / `public/engine-misc.ts:81` and referenced by tests. Information flags therefore do not feed any decision/settlement path. This is the same class of published-helper-with-no-caller defect as F3.

## Fix

1. Carry a treatment/threshold decision into `toScoutingObservationState`: derive it from the scouting record's pest values via `pestTreatmentDecision` (already used by `scout_field` at `field-work.ts:1438`) and store `treatment` alongside `pressure`, so `sprayThresholdBlock` honors the paid visit.
2. Wire `adjustedRiskRate` into the decision it documents (e.g. insurance-deductible or spray-threshold risk adjustment) or remove/reclassify it as advisory-only in `lat.md/information-programs.md`.
3. Add an end-to-end `--seed 1` test: `scout_field_visit` → a spray attempt on the same field must return `BELOW_ACTION_THRESHOLD` when the visit's treatment says not to treat.

## Evidence citations

`src/farmbench/tools/registry/info-economy.ts#scout_field_visit:528-625`, `#informationNetworkSnapshot:127`; `src/farmbench/tools/registry/info-records.ts#toScoutingObservationState:69-80`, `#appendFieldScoutingObservation:83-95`; `src/farmbench/tools/registry/field-work.ts#sprayThresholdBlock:95-122`, `#scout_field:438-450`, treatment write `:613-621`; `src/farmbench/engine/info-network.ts#knowledgeFlagReduction:485-491`, `#adjustedRiskRate:494-505`; `src/farmbench/public/engine.ts:267`; `lat.md/precision-agronomy.md#Scouting:9-11`; `--seed 1` probes `probes/out-scouting-store.json`, `probes/out-treatment.json`.

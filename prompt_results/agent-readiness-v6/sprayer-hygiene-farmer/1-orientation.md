# Stage 1 — Orientation

Seed/rulesetId/opening scenario: not re-probed. Horizon: 365 days. Evidence: source-verified.

## Evidence matrix

| Tool / schema | Registration | Handler / read | Mutation | Night caller | Persisted state | Observation | Ledger/NAV | File:symbol | Class | Verdict |
|---|---|---|---|---|---|---|---|---|---|---|
| `manage_sprayer action=status` (M/A/E) | sprayer-hygiene order 93.1, domain field_work | machines+residue, rinsate/notice counts, contaminationByField + contaminationByMachine factors, storage expiry+efficacy per product | none | n/a | hygiene seam (absent ⇒ enabled:false, empty maps) | status payload; `sprayerHygieneAlerts` feeds observation alerts (residue medium, uncontained spill high, expired medium) | none | `tools/registry/sprayer-hygiene.ts#manage_sprayer/status`; `engine/sprayer-hygiene.ts#sprayerHygieneAlerts/#contaminationFactor/#storageEfficacyFactor` | source-verified | Partially — no alert/prompt to register while seam absent (opt-in invisible) |
| `get_field_status` (*) | observability order ~4.x | field/crop/work-window reads incl. REI stamps (field.rei written at spray completion) | none | n/a | fields | field status | none | `tools/registry/observability.ts#get_field_status` | source-verified | Pass |
| `get_spray_stop_status` (*) | observability order 1.96, readOnly | work-window spray verdict + stop-rule breach check vs today's field weather (seed from dispatcher context; absent seed ⇒ breached:false) | none | stop breach priced at completion (`priceSprayStopBreach`) | — | `workWindow.spray` + formatted stopRule | none | `observability.ts#getSprayStopStatus`; `engine/spray-ticket-terms.ts#weatherForSprayStop/#priceSprayStopBreach` | source-verified | Pass |
| `get_notices` (*) | observe | notices slice (inspection fines, drift complaints, spray-stop/expired-stock notices land here) | none | Night inspection notices | notices | newest bounded slice | none | `tools/registry/observe.ts#get_notices` | source-verified | Pass |

## Trace

Orientation before loading is possible **only after** the voluntary seam exists: `hygieneFor(state)` is undefined until `registerSprayer` succeeds, statuses then read empty-but-honest (`enabled:false`, zero counts). `sprayerHygieneAlerts` returns [] for an absent seam, and no observation surface traced names `manage_sprayer register` as a next step for an unregistered sprayer — the persona must already know the tool exists. Once registered, status is complete: residue product per machine, last cleanout day/year, contamination factors per field and per machine (keys present only once written — see Stage 3), storage expiry days with live efficacy factors.

REI/PHI orientation: field REI stamp (`field.rei.untilTick/untilDay`) is written at spray completion (12h, all products — `protectionProductLabel` reiHours fixed 12) and read back via field-status/observation paths; PHI is enforced at harvest (Stage 6), not surfaced as a per-field "sprayed-at" readout in the tools traced — the agent reconstructs PHI from completed spray work orders. Work windows: `assessWorkWindow` verdict returned with enablingTool.

## Gate verdict: Partially functional

# Stage 6 — Missing fidelity

**Claim under test:** confirm removed records do not desync totals, counts or derived fields.

**Source-verified.** `src/farmbench/runner/observability.ts#applyObservability` lines 240–271 drops ~20% of fields/herds/workOrders/notices and republishes `workOrderIds`, `workOrderCount` and `noticeCount` (lines 259–262). It does **not** republish `fieldCount` (declared at `src/farmbench/engine/observe.ts#Observation` line 1736, set in `buildObservation` line 2447 from `state.fields.length`), nor `workOrderCount`'s companion derived slices such as `capacity.queue`/`crewHint`, nor `herdCount` (there is none).

**Runtime-probed.** `--seed 1` with a second field added: after `applyObservability(..., {level:'missing'})`, `fields.length` was **1** while `fieldCount` stayed **2**. `workOrderCount` and `noticeCount` matched their trimmed arrays (0/0 in this state), consistent with the source. This is a direct, observed count desync.

**Verdict:** FAIL — `fieldCount` desyncs from the published `fields` slice. Finding F1 (High).

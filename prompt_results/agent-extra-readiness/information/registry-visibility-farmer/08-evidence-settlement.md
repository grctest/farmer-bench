# Stage 8 — Evidence and settlement

Question: does information gathered through a visible info tool change a decision, not just post a notice?

## What works

- `get_info_network` exposes owned sensors, subscriptions, scouting counts, trial progress, the marketing plan and forecast-submission count - all state-derived reads that the agent uses to decide the purchases audited in the information-ROI pass.
- `scout_field_visit` persists history that `src/farmbench/tools/registry/field-work-resistance.ts#sprayThresholdBlock` consumes to block or allow a spray.

## What is broken or missing

- Discovery parity (advertised == callable) is not covered by any committed artifact or test that compares the prompt list with the dispatch verdict per phase; the mismatch in F1 is invisible to the existing evidence (committed-artifact; no registry-parity lens).
- No probe was executed in this audit.

## Evidence

- Source-verified: `observe.ts` snapshot; `field-work-resistance.ts`. Committed-artifact: lens registry has no discovery-parity case.

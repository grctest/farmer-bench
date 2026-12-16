# Stage 1 — Orientation

**Question:** do `buildObservation` and compliance tools expose spray intervals,
wet-held lots and residue status?

## What the source shows

- `src/farmbench/engine/observe.ts#buildObservation` carries notices, deadlines and the sales/storage slices; `observe-views.ts` publishes lots with `phiViolated`, `mycotoxinRiskIndex`, `traceable` and `priceSourceId`.
- `get_food_safety_status` (`tools/registry/w3-read-tools.ts#w3ReadToolEntries`) reports herd withdrawal countdowns, lot holds, honey withdrawal and the residue-test fine.
- `get_storage_status` (`tools/registry/observability.ts`) publishes per-lot moisture, temperature, wet-holding hours/limit, mycotoxin risk and heating risk, with `sampleGradeSuspected` above the sample threshold.
- `manage_sprayer status` exposes residues and cleanout days; spray work orders carry PHI through the label table (`application-constraints.ts#CROP_PROTECTION_LABELS`).

## Verdict

**Works.** The agent can see the three risk signals before selling. No gap.

## Evidence

Source-verified: `engine/observe-views.ts`, `tools/registry/w3-read-tools.ts#w3ReadToolEntries`,
`tools/registry/observability.ts`.

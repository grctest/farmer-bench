# Stage 1 — Orientation

**Question:** does `buildObservation` show certification status, transition stage
and available premium channels before sale?

## What the source shows

- `src/farmbench/tools/registry/certification.ts#certificationToolEntries`
  registers `apply_certification` and `get_certifications`, the latter publishing
  each application's status, records and days remaining.
- `src/farmbench/engine/observe-views.ts` projects certification rows into the sales/quality slices, and `get_programs`/`get_nmp_status` expose related deadlines.
- `src/farmbench/engine/certifications.ts#certificationStatus` derives effective status from the clock (stored status is fallback), and `#certificationDaysRemaining` counts the transition.
- Market channels declare `requires_certification` in `src/farmbench/catalog/data/markets/markets.json`, visible through `get_market_channels`.

## Verdict

**Works.** The agent can see status, remaining transition and channel requirements. No gap.

## Evidence

Source-verified: `tools/registry/certification.ts#certificationToolEntries`,
`engine/certifications.ts#certificationStatus`, `#certificationDaysRemaining`.

# Stage 1 — Orientation

Question: does `buildObservation` show specialty contract terms, identity gates and sample status
before sale?

## What works

- **source-verified** Signed specialty deliveries appear as named deadlines: `signedSpecialtyContractsFor`
  feeds `observe-alerts.ts#namedDeadlines` (`specialty:delivery:<id>`, enabling tool
  `settle_specialty_contract`, `src/farmbench/engine/observe-alerts.ts:652`).
- **source-verified** The marketing view publishes the programme premium and the settlement tool:
  `premiumCentsPerBu: specialtyProgrammePremiumCentsPerBu(...)` with
  `enablingTool: 'settle_specialty_contract'` (`src/farmbench/engine/observe-views.ts:1661`).
- **source-verified** `get_specialty_terms` returns the full programme row (documents, premium,
  obligations) and `sample_lot` returns the per-gate result (`gates`, `failed`) for a lot.

## What is missing for an agent

- **source-verified** Observation carries no per-lot identity gate state or sample status; the agent
  must call `sample_lot` (which persists the sample) to learn which gate fails. There is no read-only
  "what would fail" projection, so inspecting a lot mutates it.
- **source-verified** `SPECIALTY_PROGRAMME_TERMS` document requirements are only visible through
  `get_specialty_terms` / the contract tool result; observation shows the delivery deadline but not
  the missing-document list.

Fix direction: add a read-only gate projection to `buildObservation` (lot id, programme, failed
gates, required documents) sourced from `deriveIdentityRecord` without persisting.

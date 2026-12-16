# Stage 8 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence that all four guarantees held, or is the mechanic cosmetic?

## What works

- All four guarantees are inspectable in state: `costCents`, `arrivalYearIndex/Day`, `expiresYearIndex/Day`, `confidence`, `suggestion`, `conflictNoted` and optional deliverables are persisted per record, and the status action republishes them. A fixed-seed replay produces identical values.
- Replies carry consequences: reputation moves on settlement (`adjustReputation` for vet/agronomist/nutritionist), accountant deliverables write `programsState.applications` keys that the lender/tax gates verify, contract reviews feed a sale hold, and nutritionist advice can be applied to the ration.

## What is broken or missing

- No committed artifact (lens, golden attempt or reference run) prices consultations, so the four guarantees are code-verified but not measured end to end (committed-artifact; `lat.md/scoring.md#NAV and counterfactual evidence`).
- No full-year probe was executed in this audit.

## Evidence

- Source-verified: `consultation.ts` record and settlement; committed lens registry without a consultation seam.

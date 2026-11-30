# Stage 4 — Verification

Question: are credits checked against practice?

## Design intent

`lat.md/validity.md` and `lat.md/environmental-systems.md` define evidence-backed verification of stewardship.

## What works (source-verified)

- `verifyEcosystemCreditsForYear` (`ecosystem-markets.ts:300`) and `verifyEcosystemCreditsFromState` (`:336`) validate caller-supplied evidence via `ecosystemEvidenceValid` (`:174`) against persisted field/practice state, rejecting mismatched acres or unknown fields with `invalid_evidence` (`:353`). The `verify_ecosystem_credits` tool (`advanced-systems.ts:1670`) is a live caller.

## What is broken / missing for an AI agent

- **Low findings:** the generic `verifyEcosystemCredits` uses `contractYears ?? program.contract_years` (`:260`), a 3–5 year base that diverges from the one-year state-backed path. On rejection, `reasons:['invalid_evidence']` (`:353`) does not echo the accepted action labels, so the agent cannot correct the claim.

## How to fix

Default verification to one-year accrual (or surface `contractYears`), and echo accepted action labels on rejection.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`: verifyEcosystemCredits (:344)/ForYear (:397) are live; contract-year base (Low) remains open.

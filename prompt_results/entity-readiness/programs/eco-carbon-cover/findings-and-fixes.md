# Findings and fixes — eco-carbon-cover (current source)

**source-verified** unless labeled. Seed 7, `standard`, default cover-crop opening, 365-day horizon; no runtime success claimed.

## EC-01 — Practice/crop eligibility lacks a specific rejection code at enrollment [Medium]

- **Evidence**: the live tool `enroll_ecosystem_market_season` (`tools/registry/programs.ts:790-841`) checks `ecosystemFieldPracticeEligible` (field, acres, evidence actions) but never calls `ecosystemPracticeEligible(program, cropId, practice)`. Only the downstream `ecosystemEnrollmentRecord` (`ecosystem-markets.ts:134-141`) calls it and throws, which the handler returns as generic `VALIDATION_ERROR` (`:842-848`).
- **Impact**: a covered practice on an ineligible crop (e.g. `cover_crop` on `oats`) is rejected, but the agent sees an opaque validation message rather than the published eligibility reason.
- **Exact fix**: in `tools/registry/programs.ts#enroll_ecosystem_market_season`, call `ecosystemPracticeEligible(program, cropId, practice)` before field checks and return `PRACTICE_NOT_ELIGIBLE` with the program's `eligible_crop_ids`.
- **Positive regression**: `cover_crop` on `corn` with filed `plant` action enrolls and charges the catalog fee.
- **Negative regression**: `cover_crop` on `oats` returns `PRACTICE_NOT_ELIGIBLE`, no fee poster no record.

## EC-02 — Settlement uses a verification-time quote [Low]

- **Evidence**: `verifyEcosystemCredits` stores `settlementQuoteCents = ecosystemCreditPaymentCents(program, creditsIssued)` (`ecosystem-markets.ts:277-280`); `expireEcosystemRecordsForState` pays that stored quote (`:501-515`) rather than re-reading `program.credit_price_cents` at settlement.
- **Impact**: a catalog price change between verification and expiry pays the old price. Deterministic and non-exploitable by a caller, but not a live-price authority.
- **Exact fix**: in `expireEcosystemRecordsForState`, recompute from `program.credit_price_cents` (or document the quote as a locked contract price).
- **Positive regression**: payment equals current catalog price × verified credits on the settlement day.
- **Negative regression**: a cancelled/breached record posts no cash.

## EC-03 — Prompt's tool-surface location is stale [Low]

- **Evidence**: `enroll_ecosystem_market_season` is registered in `tools/registry/programs.ts#programsToolEntries:774`; only `verify_ecosystem_credits` is in `tools/registry/advanced-systems.ts`.
- **Impact**: an agent following `advancedSystemsToolEntries` will not find the enrollment tool; capability is present and provider-visible.
- **Exact fix**: documentation-only — correct the prompt's tool-surface citation.
- **Positive regression**: `enroll_ecosystem_market_season` is visible in the provider schema with `recordId`/`measurementUncertaintyPct` extras.
- **Negative regression**: an unknown program id returns `UNKNOWN_PROGRAM` with no state change.

## Now-fixed / resolved

- `ecosystemPracticeEligible` is live (called by `ecosystemEnrollmentRecord`:137).
- `ecosystemEnrollmentRecordForSeason` persists one record per field/season with the one-year contract and published fee (`programs.ts:829-841`).
- `verifyEcosystemCreditsFromState` ignores caller `practiceVerified` and validates `loggedActions` against agent-filed operations (`ecosystem-markets.ts:336-388`, `ecosystemEvidenceValid:174-200`).
- `ecosystemCreditPaymentCents` pays once per acre-year at Night; `ecosystemPermanenceClawback` + `cancel_ecosystem_enrollment` debit fines and hit buyer standing.
- `ecosystemCreditsNavCents` is scored (`scoring.ts:154`) and expiry notices are posted.

## Non-findings / verified-correct boundaries

Duplicate enrollment returns `ALREADY_SETTLED`/`NOT_FOUND`/specific codes; no caller price argument exists in enrollment/verification/settlement.

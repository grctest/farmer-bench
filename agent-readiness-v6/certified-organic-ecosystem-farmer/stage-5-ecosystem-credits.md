# Stage 5 — Ecosystem credits

Stage verdict: Fully supported by source — annual and season enrollment are distinct registrations, verification is state-backed, and settlement posts cash once; no runtime probe was performed.

## Scope

`enroll_ecosystem_market`, `enroll_ecosystem_market_season`, `verify_ecosystem_credits`, `settle_ecosystem_credits`, `cancel_ecosystem_enrollment`, registry fees, evidence, uncertainty, clawback, expiry, and NAV carry.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` (`get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits`); `src/farmbench/tools/registry/programs.ts#programsToolEntries` (`enroll_ecosystem_market_season`, `cancel_ecosystem_enrollment`) — distinct names, no shadowing | source-verified |
| Provider schema / fallback / aliases | closed schemas via `src/farmbench/tools/registry.ts#exportToolSchemas`; fallback keys via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | verify handler builds evidence from `fieldId`, `loggedActions`, `practice` and calls `verifyEcosystemCreditsFromState` (`advanced-systems.ts:1445`); settle handler checks `status === 'verified'` and `note !== 'credits settled'` | source-verified |
| Engine mutation | `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`, `#ecosystemEvidenceValid`, `#ecosystemFieldPracticeEligible`, `#verifyEcosystemCreditsForYear`, `#cancelEcosystemEnrollmentRecord`, `#expireEcosystemRecordsForState` | source-verified |
| Scheduler / Night caller | expiry is state/time-derived; no dedicated Night caller for clawback was identified in the composer | source-verified |
| Persisted state / invariants | `extendedSystems.ecosystemMarkets.records`; `src/farmbench/engine/state/invariants-advanced-systems.ts#assertAdvancedSystemsState` | source-verified |
| Observation | `get_ecosystem_markets` reports status, NAV, `ecosystemPendingClawbackCents` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents`, `#ecosystemNavCents`, `#ecosystemCreditsNavCents`; settle posts cash/other_income once | source-verified |

## Positive path

Enrollment charges a registry fee and records acres/practice. `verify_ecosystem_credits` rejects caller-forged evidence: `ecosystemEvidenceValid` requires an existing field, agent-filed log actions matching the field, and a matching practice (`src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid`). `verifyEcosystemCreditsFromState` issues one year of credits net of measurement uncertainty. `settle_ecosystem_credits` pays `ecosystemCreditPaymentCents`, sets `note: 'credits settled'`, and rejects a second call with `ALREADY_SETTLED`.

## Negative / guard path

Mismatched field/practice/logged actions yield `invalid_evidence` or practice reasons and `REJECTED`. Unknown record/program return `UNKNOWN_RECORD`/`UNKNOWN_PROGRAM`; unpaid or unverified records return `NOT_VERIFIED`/`NOTHING_TO_SETTLE`. Cancellation triggers `ecosystemPermanenceClawback`; `expireEcosystemRecordsForState` retires ended records. `ecosystemPermanenceClawback` is reached through `cancelEcosystemEnrollmentRecord` and the `get_ecosystem_markets` read, not a standalone tool.

## Source citations

- `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries`, `src/farmbench/tools/registry/programs.ts#programsToolEntries`
- `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState`, `#ecosystemEvidenceValid`, `#ecosystemFieldPracticeEligible`, `#ecosystemCreditPaymentCents`, `#ecosystemNavCents`, `#ecosystemCreditsNavCents`, `#ecosystemPendingClawbackCents`, `#ecosystemPermanenceClawback`, `#expireEcosystemRecordsForState`, `#cancelEcosystemEnrollmentRecord`

## Findings

No stage-specific defect grounded in current source. One-season vs annual semantics are separate public names; NAV carry is read by scoring.

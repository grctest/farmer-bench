# Verification

Source-only verification pass, 2026-12-29. Every check below is
`source-verified`; no `runtime-probed` claim is made. No source, test, catalog,
config or `lat.md/` file was modified.

## 1. Prompt-cited anchors

| Anchor | Present | Occurs beyond declaration | Notes |
|---|---|---|---|
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` | yes | yes (via `ecosystemEnrollmentRecord`) | practice + crop id gate |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecordForSeason` | yes | yes (`programs.ts` season tool, `scripted.ts`) | one-year contract wrapper |
| `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` | yes | yes (`advanced-systems.ts` verify tool) | state-backed integrity path |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemCreditPaymentCents` | yes | yes (`verifyEcosystemCredits`, `ecosystemNavCents`, `pricing`) | catalog-only price |
| `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` | yes | yes (`cancelEcosystemEnrollmentRecord`, `ecosystemPendingClawbackCents`) | clawback helper |
| `src/farmbench/tools/registry/advanced-systems.ts#advancedSystemsToolEntries` | yes | yes (`registry.ts` assembly) | enroll/verify/settle/get |
| `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` | yes | yes | cancel handler |
| `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` | yes | yes | season enrollment |

Also re-checked from the prompt's implementation note:
`tax.ts#applyTaxElection`, `programs.ts#fsaElectionDayFor`,
`certifications.ts#certificationHabitatWorkRecorded`,
`events.ts#activeHazardCount` all resolve. They are outside this entity's loop
and are recorded as present only.

## 2. Symbols verified and their live callers

| Symbol | File | External caller(s) |
|---|---|---|
| `ecosystemPracticeEligible` | `engine/ecosystem-markets.ts` | `ecosystemEnrollmentRecord` (internal) |
| `ecosystemEnrollmentGuards` | `engine/ecosystem-markets.ts` | `advanced-systems.ts`, `programs.ts` |
| `ecosystemEnrollmentRecord` | `engine/ecosystem-markets.ts` | `advanced-systems.ts` |
| `ecosystemEnrollmentRecordForSeason` | `engine/ecosystem-markets.ts` | `programs.ts`, `runner/scripted.ts` |
| `verifyEcosystemCreditsFromState` | `engine/ecosystem-markets.ts` | `advanced-systems.ts` |
| `ecosystemSettlementCents` | `engine/ecosystem-markets.ts` | `advanced-systems.ts`, `financial-lifecycle.ts`, `observe-views.ts` |
| `ecosystemCreditsNavCents` | `engine/ecosystem-markets.ts` | `engine/scoring.ts` |
| `ecosystemNavCents` | `engine/ecosystem-markets.ts` | `advanced-systems.ts` (get_ecosystem_markets) |
| `ecosystemPendingClawbackCents` | `engine/ecosystem-markets.ts` | `advanced-systems.ts` |
| `cancelEcosystemEnrollmentRecord` | `engine/ecosystem-markets.ts` | `programs.ts` (cancel tool) |
| `expireEcosystemRecordsForState` | `engine/ecosystem-markets.ts` | `engine/compliance.ts#sweepComplianceFilings` |
| `ecosystemRecordExpired` | `engine/ecosystem-markets.ts` | `financial-lifecycle.ts` |
| `ecosystemCreditsSettled` | `engine/ecosystem-markets.ts` | `advanced-systems.ts`, `observe-views.ts`, `scoring.ts`, `profit-opportunities.ts` |
| `ecosystemSettlementMarker` | `engine/ecosystem-markets.ts` | `advanced-systems.ts` |
| `ecosystemSettlementOnceKey` | `engine/ecosystem-markets.ts` | `advanced-systems.ts`, `financial-lifecycle.ts` |
| `ecosystemYearsHeld` | `engine/ecosystem-markets.ts` | `programs.ts` cancel, `ecosystemPendingClawbackCents` |
| `ecosystemEvidenceValid` | `engine/ecosystem-markets.ts` | internal verify paths |
| `ecosystemFieldPracticeEligible` | `engine/ecosystem-markets.ts` | both enrollment handlers, `verifyEcosystemCreditsFromState` |
| `ecosystemEnrollmentDuplicate` / `ecosystemStackingConflict` | `engine/ecosystem-markets.ts` | `ecosystemEnrollmentGuards`, `verify*` |

## 3. `lat.md` anchors checked

| Doc anchor | Resolves | Consistent with source |
|---|---|---|
| `lat.md/marketing-channels.md#Ecosystem markets` | yes (line 69) | mostly; "settled inside a season" is contradicted by EC-05 |
| `lat.md/finance.md` | yes | ledger / Night sequencing claims hold |
| `lat.md/enterprise-economics.md#Ancillary income` | yes | NAV and ancillary income framing holds |
| `lat.md/tool-catalog.md` | yes | lists `advancedSystemsToolEntries` coverage |
| `lat.md/tool-plumbing.md` | yes | no dedicated ecosystem handler section |
| `lat.md/tools.md` | yes | registry filters match source |

## 4. Registration and surface checks

| Check | Result |
|---|---|
| Exactly one registry entry per tool name | Pass — `get_ecosystem_markets`, `enroll_ecosystem_market`, `verify_ecosystem_credits`, `settle_ecosystem_credits` (`advanced-systems.ts`); `enroll_ecosystem_market_season`, `cancel_ecosystem_enrollment` (`programs.ts`) |
| Provider-visible (no placeholder, not `agentSafe:false`) | Pass |
| `availableToolsForState` admits them | Pass — no `available` / `prerequisite` gate; season + cancel are `M/A/E`, the rest `*` |
| Schema admits every handler-read argument | Mostly — `verify_ecosystem_credits` declares `field_id` but only reads `fieldId` (EC-12) |
| No caller price argument accepted | Pass |
| Phase lock / capacity / inventory / cash prerequisites | No hidden state; only `cashCents >= feeCents` at enrollment |
| Night caller for `expireEcosystemRecordsForState` | Pass — `sweepComplianceFilings` (`compliance.ts`) and `advanceFinancialLifecycles` |
| Live settlement ledger account | Pass — `other_income` in `CHART_OF_ACCOUNTS` |
| NAV bucket | Pass — `ecosystemCredits` holding 1.0 / forced 0.5, reconciled in `scoring.ts` |
| State invariant coverage | Partial — id/date/percent checks present; no one-active-record-per-field-year assertion (EC-02) |
| Exported observation deadline | Present (`ecosystem:end:<id>`) but outside the 60-day horizon for in-season enrollments (EC-05) |

## 5. Committed artifacts consulted (context only, not current status)

| Artifact | Use |
|---|---|
| `prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer/probes/probe-ecosystem-loop.seed1.out` | Dated seed-1 scenario (F-001, 40 ac, program terms); opening-scenario reference only |
| `prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer/findings-and-fixes.md` | Prior finding lineage (`F1`–`F10`) |

Neither artifact was taken as proof of today's behaviour; every finding was
re-derived from the current `src/` tree.

## 6. Checks not run

- No `bun test`, no full check chain.
- No fixed-seed dispatcher probe (no operator authorization).
- No live model provider.
- Result: every claim is `source-verified`; runtime status remains un-probed,
  though the EC-01 path is impossible by construction in the current source.

## Summary

- Anchors checked: 10 cited + 4 implementation-note anchors
- Missing anchors: 0
- Zero-caller anchors: 0
- Unexported anchors: 0
- lat.md references unresolved: 0

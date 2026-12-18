# Verification record: `eco-water-quality` (re-run)

## Method and evidence frame

- Source-first static audit of the current codebase. **No `bun test`, test harness, full check chain, CI check or live model provider** was run, per operator instruction. No fixed-seed dispatcher probe was authorized; runtime behavior was **not re-probed**. No subagents were spawned.
- Recorded frame for any evidence used: seed `1`, ruleset `realism_v1` with `standard` difficulty (`run-config.ts:207, :233`), default opening scenario, 365-day horizon. This frame is recorded, not executed.
- Labels: **source-verified** for current statements (including source-derived arithmetic that proves a double-count or a collapsed term); **historical** for prior-audit text; no **runtime-probed** or **committed-artifact** claim is made.
- Design docs read first: all non-test `lat.md/*.md` focus set (`finance.md`, `marketing-channels.md#Ecosystem markets`, `environmental-systems.md#Manure application`, `enterprise-economics.md#Ancillary income`, `compliance-trade.md#Compliance filings`) plus the implementation map (`tool-catalog.md`, `tool-plumbing.md`, `tools.md`), root `README.md` and `CHANGELOG.md`. `lat.md/tests/**`, `plans/` and `deferred/` were not used to establish status.

## Source files inspected (current)

| Area | Files / symbols (current line numbers) |
|---|---|
| Catalog row and schema | `catalog/data/ecosystem-markets/programs.json:4-57` (eco-water-quality `:22-39`); `catalog/schemas.ts:1310-1360`; `catalog/ecosystem-markets.ts:20-63`; `catalog/loader.ts:493, :827-842` |
| Engine loop | `engine/ecosystem-markets.ts`: `allocateEcosystemRecordId :45-69`, `ECOSYSTEM_SHORT_TERM_CONTRACT_YEARS :72`, rates `:76-83`, `ecosystemShortTermProgram :104-111`, `ecosystemPracticeEligible :142-154`, `ecosystemRegistryFeeCents :157-162`, `ecosystemCreditUnits :165-185`, `ecosystemEnrollmentRecord :188-227`, `ecosystemEnrollmentTermYears :229-234`, `ecosystemEvidenceValid :237-263`, `requiredActionsForPractice :266-276`, `ecosystemFieldPracticeEligible :279-312`, `ecosystemStackingConflict :314-335`, `ecosystemEnrollmentDuplicate :338-351`, `ecosystemEvidenceKind :360-366`, `ecosystemSoilTestEvidence :368-379`, `ecosystemCreditsSettled :400-408`, `ecosystemSettlementCents :416-427`, `ecosystemSettlementMarker :434-444`, `ecosystemSettlementOnceKey :453-472`, `verifyEcosystemCredits :474-519`, `ecosystemEnrollmentRecordForSeason :521-529`, `verifyEcosystemCreditsForYear :535-626`, `verifyEcosystemCreditsFromState :633-744`, `ecosystemCreditsNavCents :747-766`, `cancelEcosystemEnrollmentRecord :768-788`, `ecosystemRecordExpired :791-803`, `expireEcosystemRecords :806-826`, `expireEcosystemRecordsForState :834-928`, `ecosystemCreditPaymentCents :930-939`, `ecosystemNavCents :941-951`, `ecosystemPermanenceClawback :953-993`, `ecosystemYearsHeld :998-1005`, `ecosystemPendingClawbackCents :1007-1019` |
| Public tool handlers | `tools/registry/advanced-systems.ts:307-349` (`get_ecosystem_markets`), `:2043-2193` (`enroll_ecosystem_market`), `:2195-2292` (`verify_ecosystem_credits`), `:2294-2396` (`settle_ecosystem_credits`); `tools/registry/programs.ts:1512-1711` (`enroll_ecosystem_market_season`), `:1712-1838` (`cancel_ecosystem_enrollment`); `tools/registry/records.ts:20-41` (`file_log_entry`); `tools/registry/observe.ts:1383-1400` (`get_programs` FSA/CRP only) |
| Plumbing / availability | `tools/registry.ts:962-970` (`providerVisibleTools`), `:1054-1088` (`availableToolsForState`), `:1157+` (`exportToolSchemas`); `runner/tool-validation.ts:252-299` (`validateToolArgs`, `normalizeToolArgKeys`); `runner/dispatcher.ts:394-403, :1538` (catalog pin and context); `tools/input-schema-fallbacks.ts:526-533` |
| Night / ledger / NAV / invariants | `engine/compliance.ts:316-324` (Night sweep call); `engine/scoring.ts:279-310, :886-909, :1380-1401, :1424-1447`; `engine/state/invariants-advanced-systems.ts:1009-1094`; `engine/soil-test.ts:441-462`; `engine/verification.ts:212-249, :599-626`; `engine/programs.ts:108-120` (`programStackingAllowed`), `:265-284` (`crpConservationConflict`); `tools/registry/programs.ts:573, 756, 796, 1280, 1483` and `tools/registry/leases.ts:2209` (FSA/CRP stacking callers) |
| Prior report (historical lead only) | `prompt_results/entity-readiness/programs/eco-water-quality/{README,findings-and-fixes,verification,stage-1..5}.md` — EW-01..EW-10 and F-01..F-07 |

## Cross-check of the five section-3 stages

| Stage | Verdict | One-line current-source basis |
|---|---|---|
| 1 Catalog identity | Fully functional | Row loads and is the only authority for practice/crop/fee/price/unit (`programs.json:22-39`; `catalog/schemas.ts:1318-1344`) |
| 2 Eligibility | Fully functional | `ecosystemPracticeEligible` label gate + filed-`fertilize` evidence (`catalog/ecosystem-markets.ts:24`; `verification.ts:599-626`) |
| 3 Enrollment | Partially functional | Fee and record persist, but season path collapses permanence (F-01) and advanced path skips guards (F-02) |
| 4 Evidence authority | Partially functional | `verifyEcosystemCreditsFromState` is state-bound, soil-test gated, flag-forgery resistant; caller-controlled uncertainty fails Effective gate (F-03) |
| 5 Payment/permanence/stacking | Partially functional | No caller price, field-year once-key and clawback wired; permanence diluted (F-01), stacking year-key residual (F-04), NAV quirk (F-05) |

## Technical support vs economic result

- **Technical support:** *partially supported*. All public names are single, provider-visible registry entries with no placeholder/shadow registration and admit their documented actions and aliases; handlers mutate persisted state through the engine; the Night sweep and ledger/NAV/invariants consume the same state. The loop is broken only at the enumerated guard/term points (F-01, F-02, F-04), not at the core payment path.
- **Economic viability:** *not established*. Source arithmetic: `1 acre × 12 lb-N/acre-year × 900c = 10,800c` gross credit against a `250c/acre` registry fee, less `measurementUncertaintyPct` and gated on a current-year filed soil test plus a filed agent `fertilize` action. Whether a seed-1 365-day agent can actually file that evidence, verify and settle was not probed, so no run result is claimed.

## Resolved since prior audit (re-verified against current source)

- Prior F-03 (cancelled/expired re-verifiable): status gates present in all verify paths and at settle; **resolved**.
- Prior duplicate-caller-id harness-crash half of F-02: engine-allocated ids in both enrollment tools; **resolved**. Duplicate field-year guard asymmetry remains open as F-02.
- Prior EW-01 / double payment: field-year `ecosystemSettlementOnceKey` enforced in verify, settle and Night sweep; **resolved** for cash; transient NAV double-count remains as F-04.
- Prompt-listed resolved items (FSA election recovery, CRP/fsa items, hand-built flags and caller prices rejected) were checked where they intersect this entity: hand-built `practiceVerified`/`loggedActions` and caller price are rejected. The FSA/CRP items are outside this entity's loop and were not re-litigated.

## Limits

- No 365-day run, so repeatability-to-terminal-state and harness-fault-freedom are inferred from static once-key/invariant structure, not observed.
- Dispatcher admission and schema normalization were traced by symbol (`validateToolArgs`, `normalizeToolArgKeys`, `invokeToolCore`) but not exercised.
- Committed artifacts and prior reports are dated evidence only; they establish neither today's runtime success nor today's failure.
- Source-only proofs here are limited to code-level impossibilities/double-counts; they do not claim any action succeeded at runtime.

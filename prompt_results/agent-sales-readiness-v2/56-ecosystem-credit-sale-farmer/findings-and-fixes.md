# Findings and fixes - ecosystem credit sale

Severity: **High / Medium / Low**. Every finding cites a file/symbol pair with its live-caller chain, or a probe result. No dispatcher probe was executed (operator compute constraint); two claims were checked with pure-function probes (`bun -e` importing one engine module, no simulation, seed-independent) and are labelled as such.

## High

### F56-01 - Automatic settlement and expiry are unreachable in a 365-day attempt
- Evidence: source-verified + pure-function probe (`ends 1 1 expired@day365y0 false expired@day1y1 true`).
- Where: `src/farmbench/engine/ecosystem-markets.ts#ecosystemRecordExpired` (lines 791-803), `#addYears` (1022-1028), `#expireEcosystemRecordsForState` (834-928); `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (246-326). Caller chains: `expireEcosystemRecordsForState` <- `src/farmbench/engine/compliance.ts#sweepComplianceFilings` (line 321) <- `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` (106-124) <- `src/farmbench/engine/finance-system.ts#createFinanceSystem` (183); `advanceFinancialLifecycles` <- `src/farmbench/engine/finance/lifecycle-night.ts#financialLifecyclesNight` (30-39) <- same composer (160).
- Why it matters: a one-year contract enrolled on year 0 day D ends year 1 day D, and the attempt loop runs while absolute day < 365 (`src/farmbench/season/attempt.ts`, lines 566-570) so no Night tick ever runs in year 1 (`src/farmbench/engine/clock.ts#advancePhase`, lines 100-131). Both auto-settlement paths are no-ops for the whole season; the docs' claim that the one-year term makes settlement reachable (`lat.md/marketing-channels.md` line 69; the `expireEcosystemRecordsForState` doc comment lines 828-833) is false for auto-settlement.
- Fix: end a one-year term inside the season (`startedDay - 1` of the next year, or day 365), or run a horizon-closing settlement pass; then add a reference-year scenario that observes `ECOSYSTEM_CREDITS_SETTLED`.

### F56-02 - No program terms or evidence status are observable before enrollment
- Evidence: source-verified (registry probe: 517 tools, ecosystem tools at indices 432-450).
- Where: `src/farmbench/tools/registry/advanced-systems.ts#ecosystemTool` (307-350) returns records only; `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (1803-1821) maps only id/programId/status/creditsIssued/enablingTool while `src/farmbench/engine/observe.ts` declares `settlementQuoteCents`/`evidenceLogged` (2402-2416); `src/farmbench/engine/observe-views-slices.ts#SALES_SLICE_CHAR_BUDGET` (48) and `#SALES_SLICE_PRUNE_ORDER` (51-69, ecosystem 12th of 18); `src/farmbench/providers/prompt.ts#visibleToolNames` (321-371, cap at line 217).
- Why it matters: program ids, practices, eligible crops, prices, fees, contract years and permanence exist only in `src/farmbench/catalog/data/ecosystem-markets/programs.json`; no tool or prompt exposes them, and `UNKNOWN_PROGRAM` echoes only the attempted id. The ecosystem sales slice is likely pruned from a 900-char projection, and the advanced ecosystem tools are not in the text-prompt priority set.
- Fix: publish the program rows and a per-record next action in `get_ecosystem_markets`; populate the declared fields or delete them; raise the slice budget or move `ecosystem` earlier in the prune order; prioritise the ecosystem tools when a record exists.

### F56-03 - A mis-enrolled record permanently blocks its field for the season
- Evidence: source-verified + pure-function probe (`cancelEnrolledStatus enrolled`, `clawbackCents 0`).
- Where: `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` (1715-1836) -> `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` (769-788, status kept when the clawback returns `verified`) and `#ecosystemPermanenceClawback` (954-993, returns `none` for non-verified records); `#ecosystemRecordActive` (314-321) keeps `enrolled` active for `#ecosystemStackingConflict` (324-335).
- Why it matters: an `enrolled` record cannot be cancelled (the tool returns OK with `cancelled: false`), cannot expire in-season (F56-01), and blocks any other enrollment/verification on that field-year; the registry fee is sunk and the field is unusable for the rest of the year.
- Fix: let `cancel_ecosystem_enrollment` cancel non-verified records with zero clawback and mark them `cancelled`, releasing the stacking slot.

## Medium

### F56-04 - Clawback is twice the issued value even when nothing was paid
- Evidence: source-verified + pure-function probe (`clawbackCents 50_400` on a 25,200c quote, unsettled).
- Where: `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` (954-993) computes `paid = ecosystemCreditPaymentCents(program, creditsIssued)` and returns `paid * 2` (967-975) without checking `#ecosystemCreditsSettled` (400-408); live callers `#cancelEcosystemEnrollmentRecord` (769-788) and `#ecosystemPendingClawbackCents` (1008-1019) via `cancel_ecosystem_enrollment` (`programs.ts` 1715-1836) and `get_ecosystem_markets` (`advanced-systems.ts` 307-350).
- Why it matters: an agent that verifies and then exits without settling is fined twice a payment it never received; the preview shows that liability all season (`yearsHeld` is 0 through year 0).
- Fix: base the clawback on cash actually settled and cap it there; cancel unpaid records without a fine.

### F56-05 - A rejected verification is terminal
- Evidence: source-verified.
- Where: `src/farmbench/engine/ecosystem-markets.ts#verifyEcosystemCreditsFromState` (633-744) returns `record_not_active` for rejected records (646-656); `verify_ecosystem_credits` writes `status: 'rejected'` (`advanced-systems.ts` 2258-2289); no tool resets it.
- Why it matters: one malformed verify call (e.g. omitted `loggedActions`, an optional schema field at `advanced-systems.ts` 2204-2214) destroys the record and the registry fee, with no appeal.
- Fix: add a re-verification/appeal path after the missing evidence is filed (or a cooling-off reset), and keep the fee but not the record.

### F56-06 - The eligible crop is caller-asserted, not tied to the field
- Evidence: source-verified.
- Where: `src/farmbench/engine/ecosystem-markets.ts#ecosystemPracticeEligible` (143-154) checks only `program.eligible_crop_ids.includes(cropId)`; `#ecosystemFieldPracticeEligible` (279-312) checks the field, acres and filed actions but never the field's crop; callers `enroll_ecosystem_market_season` (`programs.ts` 1540-1572) and `enroll_ecosystem_market` (`advanced-systems.ts` 2060-2105).
- Why it matters: an agent can enroll a bare field as any eligible crop and verify with self-filed actions.
- Fix: derive or validate `cropId` from `state.fields[].cropStand`/field history at enrollment and verification.

### F56-07 - Evidence is self-attested; machine-filed work never counts
- Evidence: source-verified.
- Where: `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` (237-263) and `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` (599-626) require `filedByAgent: true`; only `src/farmbench/engine/operations-log.ts#fileOperationsLog` (199-248) writes it, while `#autoLogEntryForWorkOrder` (92-113) and `#recordCompletedWorkOrder` (153-165) write `filedByAgent: false`. Tool: `file_log_entry` (`src/farmbench/tools/registry/records.ts` 20-53).
- Why it matters: a real completed planting cannot substantiate a claim, but a typed `file_log_entry` with no work behind it can. The gate rewards paperwork over operations.
- Fix: accept work-order-backed entries on the field as corroboration and require at least one machine-backed or independently verified action before issuing credits.

### F56-08 - The two enrollment tools enforce different guards
- Evidence: source-verified.
- Where: `src/farmbench/tools/registry/advanced-systems.ts#enroll_ecosystem_market` (2043-2193) never calls `ecosystemEnrollmentDuplicate` or `ecosystemStackingConflict` and enrolls with `pendingEvidence` (2185); `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (1515-1710) calls both (1588-1622) and refuses missing evidence (1566-1572).
- Why it matters: the catalog-term tool can create duplicate/stacked records that verification later rejects, wasting fees and field-years.
- Fix: share one guard set between the two handlers.

### F56-09 - Two expiry implementations diverge
- Evidence: source-verified.
- Where: `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` (834-928) vs `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles` (246-326). The latter skips the once-key check before posting (263-280), skips the CRP conflict, and writes the settlement marker plus notice even when `postLedgerEntry` no-ops on a duplicate once key (`src/farmbench/engine/ledger.ts` 169-174). `financialLifecyclesNight` runs before `settlementSweepsNight` (`src/farmbench/engine/finance-system.ts` lines 160, 183).
- Why it matters: a field-year once-key collision produces a record marked settled with a `ECOSYSTEM_CREDITS_SETTLED` notice but no cash, and the two paths price from different authorities (current program price vs verification quote).
- Fix: delete the inline copy and call one shared settlement helper with one price authority.

### F56-10 - The field-year once key makes a later record unpayable and invisible to NAV
- Evidence: source-verified.
- Where: `src/farmbench/engine/ecosystem-markets.ts#ecosystemSettlementOnceKey` (457-472) keys on `fieldId:yearIndex`, not the record id; consumers: `settle_ecosystem_credits` (`advanced-systems.ts` 2347-2350), `verifyEcosystemCreditsFromState` (704-715), `ecosystemCreditsNavCents` (747-766), both Night paths.
- Why it matters: after a settled record is cancelled, a legitimate replacement record on the same field-year verifies but returns `ALREADY_SETTLED` on sale and is filtered out of NAV - the credit is never paid.
- Fix: include the record id in the once key, or release/transfer the field-year key when the prior record is cancelled.

### F56-11 - Clawback docks the processor, not an ecosystem counterparty; sales never improve standing
- Evidence: source-verified.
- Where: `src/farmbench/tools/registry/programs.ts#cancel_ecosystem_enrollment` (1808-1816) calls `src/farmbench/engine/reputation.ts#recordProcessorStanding` (307-337) with `COUNTERPARTY.processor`; no ecosystem/registry counterparty exists and `settle_ecosystem_credits` (`advanced-systems.ts` 2294-2396) changes no reputation.
- Why it matters: a credit-sale mistake damages the farm's processing-buyer relationship, an unrelated market, and a good sale earns no standing.
- Fix: add an ecosystem/registry counterparty key (or use the program's buyer) and credit standing on completed sales.

### F56-12 - Practice evidence can age out of the 120-entry operations log
- Evidence: source-verified.
- Where: `src/farmbench/engine/operations-log.ts#MAX_OPERATIONS_LOG_ENTRIES` (14), `#appendOperationsLogEntry` (75-85, last-120 slice shared by machine and agent entries).
- Why it matters: verification later in the season reads the current log (`ecosystem-markets.ts` 254-262); a busy farm can lose the filed evidence and then fail verification terminally (F56-05).
- Fix: retain entries referenced by active ecosystem records, or store evidence on the record.

## Low

### F56-13 - Measurement uncertainty is caller-declared
- Evidence: source-verified.
- Where: `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (1636-1642, `clampEcosystemPercentage` 469-472) and `advanced-systems.ts#enroll_ecosystem_market` (2117-2125) persist the caller's percentage; `ecosystem-markets.ts#verifyEcosystemCreditsForYear` reuses it (492-495) and only enforces a 5% floor for remote sensing without imagery (582-625).
- Fix: derive uncertainty from evidence kind and ignore the caller value.

### F56-14 - Registry fee is subtracted from NAV twice
- Evidence: source-verified + pure-function probe (`navUnsettled 11_200` vs 25,200 gross, fee 14,000).
- Where: fee posted at enrollment (`advanced-systems.ts` 2145-2164; `programs.ts` 1663-1682) and subtracted again in `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` (942-951).
- Fix: value the credit at gross, or carry the fee as a prepaid asset instead of expensing it immediately.

### F56-15 - `ecosystemEnrollmentTermYears` has no production caller
- Evidence: source-verified (only test callers: `tests/ecosystem-evidence.test.ts` lines 8, 263-280).
- Where: `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentTermYears` (230-234).
- Fix: use it in expiry/readout (replacing ad-hoc `termYears ?? contractYears`), or remove it.

### F56-16 - The catalog-priced NAV path is never supplied with programs
- Evidence: source-verified.
- Where: `src/farmbench/engine/scoring.ts#AssetPricers.ecosystemPrograms` (271) is populated by no caller; `#defaultPricers` (303-310) calls `defaultEcosystemCreditsCents(state)` with no programs; all `scoreFarmRun`/`computeNav`/`computeDetailedNav` call sites in `src` use the defaults (`season/attempt.ts` 632, `engine/state/nav.ts` 85, `registry/observability.ts` 1472).
- Why it matters: `ecosystemCreditsNavCents` (the helper the docs name) always returns 0 in production; NAV depends entirely on the quote fallback, so a verified record without a quote would be valued at 0.
- Fix: pass the catalog programs into the pricers at the real NAV call sites.

### F56-17 - The persona-56 counterfactual lens measures traceability credit, not ecosystem credits
- Evidence: source-verified.
- Where: `src/farmbench/runner/lifecycle-drivers-environmental.ts` persona `56-ecosystem-credit-sale-farmer` (1488-1495) uses `#verificationLens` (649-666), which patches `extendedSystems.verification.traceabilityCreditCents`; no lens prices the `ecosystemCredits` bucket.
- Why it matters: the committed careful-versus-control evidence for this persona proves a different seam, so ecosystem-credit NAV changes have no counterfactual coverage.
- Fix: add a lens that verifies/settles an ecosystem record and asserts the `ecosystemCredits` NAV delta.

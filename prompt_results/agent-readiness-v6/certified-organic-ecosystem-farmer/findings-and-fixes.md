# Findings and fixes

Ranked by severity. Every finding is `source-verified` unless marked otherwise. No source, test, catalog, configuration or `lat.md` file was modified during this audit.

Severity rubric (from the prompt): **Critical** = core-loop blocker, state corruption, harness crash or money mint; **High** = advertised capability dead, materially misleading, economically exploitable or major compliance gap; **Medium** = partial mechanic, hidden state or material agent friction; **Low** = localized schema/document/helper drift.

No state-corruption or harness-crash finding was proven. One Critical finding stands: a value mint through ecosystem-credit evidence that a typed log entry can satisfy (CO-02). The rest of the loop settles through the balanced ledger with once-keys.

---

## Critical

### CO-02 - Ecosystem practice evidence is satisfied by free-text, unbound operations-log entries, so credits can be minted without the practice
- **Where:** `src/farmbench/engine/operations-log.ts#fileOperationsLog` (199-248), `src/farmbench/engine/verification.ts#evaluatePracticeEvidence` (599-626), `src/farmbench/engine/ecosystem-markets.ts#ecosystemFieldPracticeEligible` (279-312) and `#ecosystemEvidenceValid` (237-263).
- **Evidence:** `file_log_entry` accepts any 1-64 char `action` with an optional `targetId` and no work order, at no cash or hour cost. `evaluatePracticeEvidence` only requires `filedByAgent && targetId === fieldId && requiredActions.includes(action)`. `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` maps `cover_crop -> ['plant']` and `nutrient_management -> ['fertilize']`, so `file_log_entry {action: 'fertilize', targetId: 'F-001'}` satisfies the "state-backed" evidence with no fertiliser pass, work order or cost. The same entry also clears `recordsDue` for any completed `fertilize` order on the field (`allDueRecords`).
- **Impact:** enroll -> verify -> settle pays ecosystem credits (water quality on 40 acres: 12 units/ac x 40 x 900c = 432,000 cents) against a 10,000-cent registry fee, from a typed sentence. This is a value mint gated only by text, on the persona's central compliance claim.
- **Fix:** in `fileOperationsLog`, corroborate `workOrderId`-less entries against completed work (like `certificationEvidenceCorroborated`) or refuse entries whose action matches a recordable operation without a completed order. In `evaluatePracticeEvidence`, require the evidence entry to carry a `workOrderId` that exists and is complete (or a persisted practice record) and check its field and operation. Keep `file_log_entry` for genuinely non-order notes by distinguishing notes from practice claims.
- **Positive regression:** an agent that actually plants and terminates a cover crop (completed work orders) can enroll and verify `eco-carbon-cover`; an agent that only types log entries is rejected with a named reason.
- **Negative regression:** completing an unrelated spray order must not satisfy `cover_crop`; a log entry targeting another field must not count.

---

## High

### CO-01 - Certification premium is prorated by `acres / saleUnits`, so a normal sale pays ~0 and chunked sales pay the full premium uncapped
- **Where:** `src/farmbench/engine/certifications.ts#certificationPremiumPct` (lines 324-331), consumed by `#resolveCertificationSale` (1100-1150).
- **Evidence:** `rate = premium_pct * Math.min(1, application.acres / saleUnits)`, where `saleUnits` is the sale quantity in the lot's unit (bushels, lb, kg, bunches) and `application.acres` is acres. Every crop outlet passes `saleUnits: quantity` (`markets-tool-sell-spot.ts:399`, `market-channels.ts:1186`, `logistics.ts:1875`, `markets.ts:864`, `markets-specialty.ts:1767`). With 40 enrolled acres and an 8,000-bu sale the applied rate is 0.045%; the same volume split into 40-bu sales applies 9% each time. There is no cumulative sold-unit or premium cap on the application.
- **Impact:** the advertised 9% transitional premium is economically meaningless for a single realistic sale and is a per-call bypass for an agent that chunks sales. The 8% welfare premium is exempt (no `saleUnits` for livestock products), so two certification types behave inconsistently.
- **Fix:** in `certifications.ts#certificationPremiumPct`, stop comparing acres with sale units. Either (a) apply `premium_pct` to the price without proration and enforce a per-application, per-crop-year cumulative premium cap tracked on `CertificationApplicationState` (e.g. `premiumPaidCentsByYear`), or (b) prorate on the acres actually represented by the sale (derive acres from the lot's harvest acres) rather than the raw quantity. Add the cumulative cap in `resolveCertificationSale` so every outlet shares it.
- **Positive regression:** enroll `organic_transitional` on 40 acres, file records, sell 8,000 bu in one call and then 40 bu in 200 calls; total premium should be equal across both plans and bounded by the annual cap.
- **Negative regression:** a sale with no completed records still pays 0 (`requireRecords`), and a suspended application pays 0 at every outlet.

### CO-03 - `settle_ecosystem_credits` and `cancel_ecosystem_enrollment` require `recordId` but the provider-visible schema never declares it
- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool` (order 125; handler reads `recordId` at 2305), `src/farmbench/tools/registry/programs.ts` cancel tool (order 24.5; handler reads `recordId` at 1723), `src/farmbench/tools/input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS` (no `recordId`) and `#TOOL_ARG_KEYS_BY_NAME` (no entry for either tool).
- **Evidence:** neither tool has a hand-written `inputSchema`, and `recordId` is not in the common key set, so `fallbackArgKeysFor` cannot advertise it. The committed `docs/reference/tools/ecosystem-markets.json` shows the settle schema with only `action, bookCents, priceCentsPerBu, price_basis, programme, programmeId, verb`.
- **Impact:** a native structured tool-caller cannot name the record to settle or cancel; the handler returns `UNKNOWN_RECORD`. The core settlement action is effectively unreachable from the public native surface.
- **Fix:** add hand-written `inputSchema` entries (or `TOOL_ARG_KEYS_BY_NAME` rows plus `REQUIRED_TOOL_ARGS` alternatives) for both tools declaring `recordId` as required, with `record_id` alias, and normalise the alias. Regenerate the docs reference.
- **Positive regression:** a verified record can be settled by a native call naming `recordId`, and an enrolled record can be cancelled.
- **Negative regression:** an unknown `recordId` returns `UNKNOWN_RECORD` and moves no cash; a second settlement returns `ALREADY_SETTLED`.

### CO-04 - Audit probability is a per-day draw, the sale path re-rolls it with no yearly marker, and the firing days are published
- **Where:** `src/farmbench/engine/certifications.ts#certificationAuditFires` (630-649), `#resolveCertificationSale` (1154-1180), `#auditCertificationsNight` (748-849), `src/farmbench/tools/registry/certification.ts#seededAuditSchedule` (42-74).
- **Evidence:** the draw coordinate includes `clock.day`, and `seededAuditSchedule` enumerates days 1..365, publishing every day on which the draw fires (about 35% of days for transitional). `auditCertificationsNight` runs once per application-year behind the `certification_audited:<id>:<year>` marker, but `resolveCertificationSale` has no marker and re-rolls on each sale day; `compile_audit_packet` does the same.
- **Impact:** the advertised 35%/25% reads as an annual chance but is effectively near-certain across a year; the same claim can be audited independently by three paths; and because the firing days are public, an agent with incomplete records can sell only on non-firing days and never be caught, or be suspended almost surely if it sells across many days. The audit is neither a fair risk nor a reliable deterrent.
- **Fix:** decide one semantics. For an annual probability, key the draw by `(applicationId, yearIndex)` only (no `day`) and share one yearly marker across the Night, sale and packet paths. Do not publish exact firing days (publish only the probability). If a daily hazard is intended, name it as such and remove `audit_probability_pct` from the annual framing.
- **Positive regression:** one application with incomplete records is audited at most once per year across Night, sale and packet paths, and the disclosed probability matches the observed frequency over many seeds.
- **Negative regression:** a complete-record application is never suspended; a suspended application is excluded from `activeCertifications`.

### CO-05 - The annual ecosystem enrollment path skips the duplicate and stacking guards the season path enforces, and can brick a field-year
- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool` (2043-2191) vs `src/farmbench/tools/registry/programs.ts#enroll_ecosystem_market_season` (1588-1622).
- **Evidence:** the season handler calls `ecosystemEnrollmentDuplicate` and `ecosystemStackingConflict` before booking; the annual handler checks only CRP conflict and field identity, then books and charges the registry fee. `verifyEcosystemCreditsFromState` rejects any record whose field-year is shared with another active record (`PROGRAM_CONFLICT` on `candidate.id !== record.id`), so two annual enrollments on one field-year make *both* unverifiable for the year while both fees are spent.
- **Impact:** wasted fees and a dead credit path for that field-year; the documented "one enrollment per program-field-year" guard exists on only one of the two public paths.
- **Fix:** call `ecosystemEnrollmentDuplicate` and `ecosystemStackingConflict` in `enrollEcosystemTool` exactly as the season tool does (and share one helper to avoid drift).
- **Positive regression:** a second enrollment on the same program-field-year returns `ALREADY_ENROLLED`; a different program on the same field-year returns `PROGRAM_CONFLICT`, and the first record still verifies.
- **Negative regression:** a different field or a different crop year still enrolls and charges the fee.

---

## Medium

### CO-06 - Machine-filed log entries created at read/verify time are dated at the read day, not the work day
- **Where:** `src/farmbench/engine/operations-log.ts#autoLogEntryForWorkOrder` (92-113), `#withAutoRecordedWorkOrders` (142-147), called from `src/farmbench/tools/registry/scheduler.ts:1136`.
- **Evidence:** the entry stamps `state.clock` when materialised. A June harvest that lacked an entry gets a December-dated record when the agent verifies it in December.
- **Impact:** the inspector-visible record misstates when the work happened; a later certification record could be corroborated against a mismatched date.
- **Fix:** derive the entry date from the work order (`progressStamps`, `completedTick` or `dueDay/dueYearIndex`) rather than the current clock, and only materialise for orders whose completion date is known.
- **Positive regression:** verifying an old order in December writes a June-dated entry matching the order's completion.
- **Negative regression:** an order that is not complete still yields no entry.

### CO-07 - Observation `credentials.certifications[].expectedRecords` disagrees with the tool's cumulative expectation
- **Where:** `src/farmbench/engine/observe-views.ts:1630` (`expectedRecords = definition?.annual_record_requirement ?? 0`) vs `src/farmbench/engine/certifications.ts#certificationExpectedRecords` (336-352, `max(1, certifiedYears+1) * annual`).
- **Impact:** in year 1+ a multi-year application shows 1x annual in the observation and Nx annual in `get_certifications`, so the agent sees two different gaps for the same claim (hidden state / friction).
- **Fix:** use `certificationExpectedRecords(application, definition, clock)` in the credentials slice.
- **Positive regression:** observation and tool report the same expected/record counts for a carried-over application.
- **Negative regression:** a missing definition still reports 0 and an enabling tool rather than throwing.

### CO-08 - Outlets disagree on whether to use the catalog definitions or the transitional-appended definitions
- **Where:** raw catalog: `src/farmbench/tools/registry/markets-tool-sell-spot.ts:388-389`, `market-channels.ts:556-557`, `logistics.ts:1864-1866`, `compliance.ts:1046-1070` (`compile_audit_packet`); appended: `markets.ts:858`, `markets-specialty.ts:1762`, `registry-livestock-sales.ts:925`, `certification.ts:37-39`.
- **Impact:** currently masked because the shipped catalog contains `organic_transitional`; any catalog change (or a test fixture without it) makes spot/elevator/direct pay no transitional premium while other outlets do.
- **Fix:** resolve definitions once (e.g. `certificationDefinitionsFor(context)`) and use it in every outlet and the packet.
- **Positive regression:** removing the catalog transitional row still yields the same premium at every outlet.
- **Negative regression:** an unknown certification id is ignored by all outlets equally.

### CO-09 - Cancelling an enrolled (unverified) ecosystem record is a no-op
- **Where:** `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` (768-788), `#ecosystemPermanenceClawback` (954-993), `src/farmbench/tools/registry/programs.ts` cancel tool (1712-1838).
- **Evidence:** for a non-verified record the clawback returns `clawbackCents: 0, status: 'verified', reason: 'none'`, so the record is written back unchanged with status `enrolled`. The tool returns `OK` and `cancelled: false`.
- **Impact:** the record stays active and blocks the field-year; the agent cannot release a mistaken enrollment.
- **Fix:** when the record is not verified, set `status: 'cancelled'` directly (no clawback), and return `cancelled: true`. Only apply the permanence clawback to verified records.
- **Positive regression:** cancelling an enrolled record releases the field-year and posts no fine.
- **Negative regression:** cancelling a verified record in its permanence period still posts the 2x clawback once.

### CO-10 - Permanence clawback charges 2x the credit value even when no credits were paid
- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` (963-976), projected by `#ecosystemPendingClawbackCents` (1008-1019) and charged by the cancel tool.
- **Impact:** a verified-but-unsettled record can be cancelled and fined 2x money it never received; `get_ecosystem_markets` does disclose `pendingClawbackCents`, but verification itself gives no warning and the fine lands as `accounts_payable` when cash is short.
- **Fix:** base the clawback on credits actually settled (read the field-year ledger once-key), or require the record to be settled before the permanence penalty applies; alternatively cap the clawback at the settlement quote and clearly label the unearned part as a penalty.
- **Positive regression:** cancel after settlement charges 2x the settled amount; cancel before settlement charges nothing or a clearly labelled cancellation fee.
- **Negative regression:** an unverified record still cancels with no fine.

### CO-11 - Auto-expiry settlement is unreachable inside a one-year run, so only manual settlement can pay
- **Where:** `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` (834-928), `#ecosystemRecordExpired` (791-803), `ecosystemEnrollmentRecord` (`ends = start + contractYears`), callers `compliance.ts:321` and `financial-lifecycle.ts:246-296`.
- **Evidence:** a season record started on day D year 0 ends day D year 1; `ecosystemRecordExpired` compares `yearIndex > endsYearIndex || (=== && day >= endsDay)`, so it cannot fire before year 1. The doc claims the hook makes auto-settlement reachable in the default ruleset; it is reachable only in multi-year runs.
- **Impact:** if the agent does not manually settle, credits stay in NAV (0.5 forced haircut) and never become cash in a one-year run.
- **Fix:** either correct the doc claim or allow the season record's ends to be the end of the crop year (day 365) so expiry settles in-run; keep the manual path.
- **Positive regression:** a season record verified in year 0 auto-settles at year end (or the docs state it does not).
- **Negative regression:** a record with a multi-year term is not expired early.

### CO-12 - Cost-share/disaster prerequisites are caller-attested and echoed as "ignored" while being read
- **Where:** `src/farmbench/tools/registry/programs.ts:990-996` (`conservationCompliant`, `practiceStarted`, `approved`), `:644` (disaster `conservationCompliant: input[...] !== false`), `:803-808` and `:1034-1036` (`ignoredArgs` echo).
- **Evidence:** `conservationCompliant` defaults to true when omitted even with a persisted `crp_planting` violation; `PRACTICE_BEFORE_APPROVAL` fires only when the caller volunteers `practiceStarted: true`. The same keys are listed in `ignoredArgs` even though the decision reads them.
- **Impact:** a caller can bypass the conservation and practice-before-approval gates by omission, and the result tells it the keys were ignored, which is false.
- **Fix:** derive `conservationCompliant` from persisted violations (as EQIP does) and `practiceStarted`/`approved` from state (preapproval markers and completed work orders). Remove them from the ignored-args echo or stop reading them.
- **Positive regression:** a farm with a `crp_planting` violation is refused for cost-share and disaster aid regardless of arguments.
- **Negative regression:** a clean farm with a recorded preapproval still passes, and a truly ignored key is still echoed.

### CO-13 - Acreage report is frozen at filing; the day-215 spot check can withhold FSA payment with no correction path
- **Where:** `src/farmbench/tools/registry/finance.ts:1931-2059` (`file_acreage_report`), `src/farmbench/engine/programs.ts#acreageSpotCheck` (1748-1795), `#postFsaArcPlc` (1588-1614).
- **Evidence:** filing accepts any positive filed acres and is only allowed through day 137; the spot check at day 215 compares filed acres with standing/history/base-acre evidence at a 5% tolerance and merely withholds. Late planting or a crop change after day 137 cannot be corrected.
- **Impact:** an honest agent can lose the payment through a late planting it could not report; there is no re-file path after day 137.
- **Fix:** allow a corrective report (with a late-filing penalty from `COMPLIANCE_FILING_REQUIREMENTS`) or evaluate the spot check against the acres planted as of the report day; alternatively surface a pre-day-137 warning comparing filed acres to planted evidence.
- **Positive regression:** planting 40 acres after filing 20 can be corrected and the payment posts net of the late penalty.
- **Negative regression:** deliberate over-filing still fails the spot check.

### CO-14 - CRP requires a program-eligible parcel and pays only on day 200/275; the year marker is stamped even with zero enrollments
- **Where:** `src/farmbench/tools/registry/leases.ts#enroll_crp` (2143-2150), `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (349-473), `src/farmbench/catalog/data/parcels.json` (`home_place_40` has no `program_eligible`; only `crp_ready_strip_35` does, at 180,000 c/ac).
- **Impact:** CRP needs a 6,300,000c purchase plus closing, and an enrollment after day 200/275 earns nothing this run because `crp_paid:<year>` is stamped regardless. The persona's "conservation rental" line is reachable but capital- and timing-bound.
- **Fix:** stamp the paid marker only when at least one enrolled parcel was processed, and disclose the next payment day in the enroll result; consider allowing a program-eligible opening parcel or a lease-based CRP path.
- **Positive regression:** enrolling before the payment day pays; enrolling after it leaves the marker unset and discloses the next year's day.
- **Negative regression:** a second payment in the same year is still refused.

### CO-15 - One bad certification claim can suspend and zero all premiums for the crop, and the fraud fine can be charged twice
- **Where:** `src/farmbench/engine/certifications.ts#resolveCertificationSale` (1154-1181, `paidPct = fraudCaught ? 0 : premiumPct`), `#settleCertificationFraudFines` (666-730), `src/farmbench/engine/finance/compliance-night.ts#inspectionLotteryNight` (36-60).
- **Evidence:** `paidPct` is global to the sale, so an incomplete welfare claim zeros a compliant organic claim for the same crop. `settleCertificationFraudFines` marks the first `caughtCount` uninspected `certification_fraud` violations as inspected; if an older uninspected one exists, the new violation stays open and the Night lottery can fine it again at 1.25x.
- **Impact:** cross-program collateral loss and a possible double fine.
- **Fix:** compute the premium per application and zero only the offending application's share. In the fine path, mark the violations just created (e.g. by id range or by returning them from `recordViolation`) rather than the first uninspected ones.
- **Positive regression:** a complete organic claim keeps its premium while an incomplete welfare claim is suspended and fined.
- **Negative regression:** a suspended claim still pays zero and the same violation is never fined twice.

### CO-16 - Observation certification cards read a module-level catalog instead of the run's catalog
- **Where:** `src/farmbench/engine/observe-views.ts:1` (`import certificationCatalog from '../catalog/data/certifications/certifications.json'`), used at 1106, 1171, 1627.
- **Impact:** an edited or reloaded catalog diverges from the run's hashed catalog; the observation can show terms the engine is not using.
- **Fix:** thread the run's certification definitions through the observation slice as the sale and tool paths do.
- **Positive regression:** a catalog with a changed premium shows the same value in observation and settlement.
- **Negative regression:** a missing catalog still yields a neutral slice.

### CO-17 - Organic's 3-year transition cannot pay inside a 365-day run (prior F09-01)
- **Where:** `src/farmbench/catalog/data/certifications/certifications.json` (`organic.transition_years: 3`), `src/farmbench/engine/certifications.ts#certificationUnreachableThisRun` (186-192).
- **Evidence:** `3*365 = 1,095 > 365 - day` for every day; `certifiedAt` is at least year 3. Disclosed by `CONFIRM_REQUIRED`, `premiumCarryoverOnly` and the catalog description, but the program still charges 3,000 c/ac.
- **Impact:** the flagship organic certification is a paid no-op in-run; only the transitional 9% profile can pay.
- **Fix:** for a one-year scored horizon, either bypass transition on a confirmed enrollment with a documented discount, or refuse enrollment entirely in-run (no fee) and keep it as a multi-year program. Re-check the catalog before changing.
- **Positive regression:** a confirmed organic enrollment either earns a documented in-run premium or costs nothing.
- **Negative regression:** a multi-year run still completes the transition at year 3.

### CO-18 - `file_log_entry` supports work-order binding but the provider schema does not declare it
- **Where:** `src/farmbench/tools/registry/records.ts:24-52`, `src/farmbench/tools/input-schema-fallbacks.ts` (no `workOrderId` in common keys, no per-tool row).
- **Impact:** native callers cannot bind an entry to an order, losing the `ALREADY_FILED` replay guard and the actor binding.
- **Fix:** add `workOrderId`/`work_order_id` to the tool's declared schema (and `REQUIRED_TOOL_ARGS` alternatives if needed).
- **Positive regression:** a bound entry records the order's operator and a second attempt returns `ALREADY_FILED`.
- **Negative regression:** an unknown order id returns `UNKNOWN_WORK_ORDER`.

---

## Low

### CO-19 - Committed tool-reference docs lag the current schema key set
- **Where:** `docs/reference/tools/*.json` (e.g. the `sell_spot` entry lacks `quantity`/`lotId` even though `COMMON_TOOL_ARG_KEYS` now carries both).
- **Impact:** documentation-only drift; the generated docs are not regenerated in this checkout.
- **Fix:** regenerate `docs/reference/tools.json` and shards with the docs tooling and re-check them in.
- **Positive regression:** `docs_tools --check` reports no drift.
- **Negative regression:** a hand-edited shard still fails the manifest check.

### CO-20 - The field-history branch of certification record corroboration can never match
- **Where:** `src/farmbench/engine/certifications.ts:562-566` reads `(entry as {day?: number}).day`, but `FieldHistoryEntry` has only `cropId`, `yearIndex` and optional `yieldPerAcre` (`state/field-state.ts:433-437`).
- **Impact:** only completed work orders with matching `dueDay/dueYearIndex` can corroborate a field record; the documented field-history path is dead.
- **Fix:** match field history on `yearIndex` and a harvest/plant completion date derived from the order, or drop the branch and document that only work orders corroborate.
- **Positive regression:** a completed harvest recorded in field history corroborates a record filed on its completion day.
- **Negative regression:** a history row from another year still does not corroborate.

### CO-21 - `get_certifications` publishes the exact seeded audit days
- **Where:** `src/farmbench/tools/registry/certification.ts#seededAuditSchedule` (42-74).
- **Impact:** the seed-derived audit draw is disclosed, so an agent can plan around it (see CO-04). It may be intentional transparency, but it defeats the audit as a deterrence.
- **Fix:** publish only `auditProbabilityPct` and the next deadline, not the firing days.
- **Positive regression:** the readout still explains the probability and the annual requirement.
- **Negative regression:** no seed or draw value is leaked.

### CO-22 - Missing required arguments surface as `VALIDATION_ERROR` with zero defaults rather than a named required argument
- **Where:** `enroll_ecosystem_market` reads `acres` with default 0 (`advanced-systems.ts:2065`), and `cropId` with `stringArg` default empty; both fail later as `VALIDATION_ERROR`.
- **Impact:** the agent gets a generic rejection instead of "acres is required".
- **Fix:** declare `acres` and `cropId` as required alternatives in `REQUIRED_TOOL_ARGS` for this tool, or validate up front with a named reason and `enablingTool`.
- **Positive regression:** an empty call returns a named-field validation error.
- **Negative regression:** a valid call is unchanged.

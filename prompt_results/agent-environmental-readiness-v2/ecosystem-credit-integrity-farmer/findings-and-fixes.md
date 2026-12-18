# Findings and fixes — ecosystem credit integrity (re-audit)

Re-audit of prompt 55 against current `src/`. Static audit only: no test, check chain or 365-day
simulation was run, so no finding below is runtime-probed. Verdict **READY-WITH-GAPS**: the
enroll → verify → settle → expire → NAV loop is live, but two High integrity gaps remain and
permanence is still not enforced by the simulation.

## Resolved since previous audit

- **F2 [Medium] Settlement once-guard is a note marker — Resolved.** Settlement is now deduplicated by a
  typed ledger once key, `ecosystemSettlementOnceKey` (`src/farmbench/engine/ecosystem-markets.ts:457-472`),
  in all three payment paths: the explicit tool (`src/farmbench/tools/registry/advanced-systems.ts:2347-2372`),
  the compliance-Night expiry sweep (`ecosystem-markets.ts:868-883`) and the financial-lifecycle pass
  (`src/farmbench/engine/financial-lifecycle.ts:279-280`), with `postLedgerEntry` itself refusing a
  repeated key (`src/farmbench/engine/ledger.ts:169-174`). The note `credits settled` is now only a
  legacy mirror read by `ecosystemCreditsSettled` (`ecosystem-markets.ts:400-408`), so the prompt's
  remaining caveat "settlement still keys on a free-text note marker" is stale.
- **F6 [Medium] NAV bucket ignores pending clawback and unpaid fees — Partially resolved.** The fee half
  is fixed: both enrollment tools require cash for `registryFeeCents` and post it to
  `professional_fees` before the record persists (`advanced-systems.ts:2134-2164`,
  `programs.ts:1651-1682`). The liability half is not: `ecosystemNavCents` still prices only
  `payment − registryFeeCents` (`ecosystem-markets.ts:942-951`) and never nets
  `ecosystemPendingClawbackCents`. Carried forward as F6 below with a new double-count sub-issue.

## Open findings (severity-ranked)

### N1 [High] Self-attested operations-log entries satisfy ecosystem verification

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemEvidenceValid` (237-263),
  `#ecosystemFieldPracticeEligible` (279-312), `#verifyEcosystemCreditsFromState` (633-744);
  evidence writer `src/farmbench/engine/operations-log.ts#fileOperationsLog` (199-248) behind the
  `file_log_entry` tool (`src/farmbench/tools/registry/records.ts:21-52`).
- **Why:** the integrity gate only requires that each claimed action appears in the operations log with
  `filedByAgent: true` and `targetId === fieldId` (`ecosystem-markets.ts:254-262`, `304-309`). The agent
  writes that log itself with arbitrary `action`/`targetId` values (`operations-log.ts:231-242`,
  `records.ts:30-47`), so an agent can file `plant`/`fertilize`/`terminate` on a field and pass
  verification without doing the work. Machine-filed entries for completed work orders are
  `filedByAgent: false` (`operations-log.ts:92-112`) and therefore do *not* count. Contrast the
  sibling certification path, which corroborates a dated claim against field history or a completed
  work order (`src/farmbench/engine/certifications.ts#certificationEvidenceCorroborated`,
  533-575). The stated purpose "so a paper claim cannot earn credits"
  (`src/farmbench/engine/verification.ts#evaluatePracticeEvidence`, 594-626) is not met.
- **Fix:** in `ecosystemFieldPracticeEligible`, corroborate each claimed action against a completed
  work order (`workOrders` with matching `fieldId`, `operation`, `status: 'complete'`) or
  `field.fieldHistory`, as `certificationEvidenceCorroborated` does; keep the log as a secondary
  index, not the authority. Add an engine reject reason `unbacked_practice:<action>` and echo it from
  `verify_ecosystem_credits`.
- **Evidence:** source-verified.

### N2 [High] `enroll_ecosystem_market` bypasses the duplicate/stacking guards

- **Where:** `src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool` (2043-2193),
  specifically 2087-2105, which checks only the CRP conflict before allocating an id; guards live in
  `src/farmbench/engine/ecosystem-markets.ts#ecosystemStackingConflict` (324-335) and
  `#ecosystemEnrollmentDuplicate` (338-351).
- **Why:** the sibling season tool refuses `ALREADY_ENROLLED` and `PROGRAM_CONFLICT`
  (`src/farmbench/tools/registry/programs.ts:1588-1622`), but the advanced tool never imports or calls
  either guard. Two records can therefore claim the same field-year (same or different program) and
  both pay a registry fee. Verification then rejects the first one it sees with `PROGRAM_CONFLICT`
  (`ecosystem-markets.ts:680-693`), so the pair is recoverable only by burning a verify call and the
  fee; meanwhile the duplicate occupies the field-year.
- **Fix:** run `ecosystemEnrollmentDuplicate(records, programId, fieldId, state.clock.yearIndex)` and
  `ecosystemStackingConflict(records, fieldId, state.clock.yearIndex)` in `enrollEcosystemTool` before
  `allocateEcosystemRecordId`, returning the same `ALREADY_ENROLLED`/`PROGRAM_CONFLICT` payloads as
  `programs.ts`. Better, move both checks into `ecosystemEnrollmentRecord` (or a shared
  `assertEcosystemEnrollmentAllowed(state, programId, fieldId)` helper) so no registry can bypass them.
- **Evidence:** source-verified.

### F1 [Medium] Permanence clawback has no Night caller (still present)

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemPermanenceClawback` (954-993).
  Callers: `#cancelEcosystemEnrollmentRecord` (769-788, calling at 778),
  `#ecosystemPendingClawbackCents` (1008-1019), and the `cancel_ecosystem_enrollment` tool
  (`programs.ts:1712-1838`, calling at 1744). No caller exists in `financial-lifecycle.ts` or
  `compliance.ts`.
- **Why:** unchanged from the previous audit. A practice breach that the agent does not voluntarily
  cancel claws back nothing; the verified record keeps its NAV and paid cash. The prompt's
  post-remediation claim that "clawback and expiry callers [were] re-verified live" is true only in
  the weak sense that the cancel tool is live: there is still no automatic enforcement. The sibling
  land-enterprise mechanic does get a Night breach posting (`src/farmbench/engine/land-enterprises.ts`,
  duty honour/clawback path at 544-640), which shows the pattern exists elsewhere.
- **Fix:** add a Night permanence audit next to `expireEcosystemRecordsForState` that re-checks
  verified records against persisted practice evidence and calls
  `cancelEcosystemEnrollmentRecord` on breach, posting the clawback through
  `postOnceKeyedLedgerEntry` with a typed `ecosystem-clawback:<recordId>` key and a notice.
- **Evidence:** source-verified.

### F4 [Medium] Verification is agent-invoked only (still present)

- **Where:** `verifyEcosystemCreditsFromState` is called only by `verify_ecosystem_credits`
  (`advanced-systems.ts:2195-2292`, calling at 2258) and by the scripted runner
  (`src/farmbench/runner/scripted.ts:703`). No Night sweep calls it.
- **Why:** an enrolled record that is never verified never becomes `verified`, never pays, and simply
  expires at term end with an `ECOSYSTEM_RECORD_EXPIRED` notice and no credits. There is no periodic
  re-verification either: evidence is checked once at call time.
- **Fix:** run a Night verification pass for due `enrolled`/`pending` records (mirroring
  `expireEcosystemRecordsForState`), writing a skipped-draw record with a reason when evidence is
  missing, and re-verify verified records once per crop year.
- **Evidence:** source-verified.

### F5 [Medium] Persona counterfactual is an unlabeled traceability proxy (still present)

- **Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` lens
  `ecosystem-credit-integrity-farmer` (1102-1109) built by `verificationLens` (649-666), which patches
  `extendedSystems.verification.traceabilityCreditCents`; `proxyLens` (1541-1544) is not applied.
- **Why:** the lens never touches `ecosystemMarkets`, so it would show the same delta with zero
  ecosystem records. It prices the clean-audit verification credit, not credit integrity. The
  committed reference artifact records exactly the patched values: `deltaCents: 60000` on seed 3
  (`docs/reference/scripted-year-baseline.json`, `lensCounterfactuals[50]`). `validity-evidence.md`
  says an advisory-only seam is represented by "the nearest priced proxy, named in its `seam` field",
  but the seam reads only `verification.traceabilityCreditCents` and the `proxy` flag is absent.
- **Fix:** either add a real ecosystem lens (season-contract enroll + verify + settle against a
  paper-enrollment control, metric `nav`, multi-day horizon) or mark this spec `proxy: true` and
  rename the seam to say it is a traceability proxy for ecosystem integrity. Add
  `ecosystemCredits` to the lens metric so the NAV bucket is actually exercised.
- **Evidence:** source-verified (lens registry) + committed-artifact (baseline delta).

### F6 [Medium] NAV valuation ignores clawback liability, double-counts the fee, and diverges from the read tool (partially resolved)

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemNavCents` (942-951),
  `#ecosystemCreditsNavCents` (747-766), `src/farmbench/engine/scoring.ts#defaultEcosystemCreditsCents`
  (279-300) and `#defaultPricers` (303-310), `#collectRawSums` (820-822).
- **Why:** (a) pending clawback is still not netted into the bucket; `ecosystemPendingClawbackCents`
  is only a readout (`advanced-systems.ts:327-330`). (b) The registry fee is subtracted from the credit
  asset even though the same fee was already paid in cash at enrollment, so NAV counts it twice:
  NAV contribution is `payment − fee` while cash already fell by `fee`. (c) The catalog-priced path is
  dead in production: `defaultPricers` always supplies `ecosystemCredits`, so
  `defaultEcosystemCreditsCents(state, pricers.ecosystemPrograms)` at 822 is unreachable, and no
  production caller supplies `ecosystemPrograms`; scoring uses the quote fallback, which tests the
  legacy note marker instead of `ecosystemCreditsSettled`/the ledger once key (285-299), while
  `get_ecosystem_markets` values the same records with the catalog price (`advanced-systems.ts:319-331`).
- **Fix:** price the bucket from `ecosystemCreditsNavCents(state, catalogPrograms)` in the production
  pricer, drop the fee subtraction (the fee is already in cash) or book it as a prepaid asset until
  settlement, subtract `ecosystemPendingClawbackCents` (or add a paired liability bucket), and make the
  fallback use `ecosystemCreditsSettled` plus `hasLedgerOnceKey` rather than the note.
- **Evidence:** source-verified.

### N3 [Medium] Claimed crop is neither persisted nor re-verified

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ecosystemEnrollmentRecord` (188-227) validates
  `ecosystemPracticeEligible` at 191; `#EcosystemMarketRecordState`
  (`src/farmbench/engine/state/advanced-systems-state.ts:294-319`) has no `cropId`; the verification
  path `#verifyEcosystemCreditsFromState` (633-744) never calls `ecosystemPracticeEligible`.
- **Why:** `cropId` is only a caller argument used for one eligibility check and then discarded. An
  agent can enroll a carbon program naming `corn` on a field growing soybean (or nothing), and
  verification never re-checks the crop: it checks only field existence, acreage and filed actions.
  The biodiversity program's eligible crops are equally unenforced after enrollment.
- **Fix:** persist `cropId` on the record (add it to the state type and invariant), and in
  `verifyEcosystemCreditsFromState` require the field's `cropStand`/`fieldHistory` for the claimed
  crop in the claim year, returning `CROP_NOT_ON_FIELD` otherwise.
- **Evidence:** source-verified.

### N4 [Medium] Over-acreage enrollment creates a permanently unverifiable record

- **Where:** `advanced-systems.ts#enrollEcosystemTool` (2071-2086) filters eligibility reasons to
  `no_field`/`unknown_field` only, while `ecosystemFieldPracticeEligible`
  (`ecosystem-markets.ts:287-299`) also emits `acres_exceed_field`; `ecosystemEnrollmentRecord`
  (188-227) does not re-check acres against a field; `ecosystemEvidenceValid` (253) rejects when
  `record.acres > field.acres`.
- **Why:** the advanced tool accepts `acres` larger than the field, posts the fee, and every later
  verification fails `invalid_evidence` because the acreage can never shrink. The season tool rejects
  the same call up front (`programs.ts:1561-1572`).
- **Fix:** include `acres_exceed_field` (and every eligibility reason) in the hard-rejection set, or
  validate acres against the field inside `ecosystemEnrollmentRecord`. Add a bounded
  `adjust_ecosystem_acres` path only if records must be repairable.
- **Evidence:** source-verified.

### N5 [Medium] `cancel_ecosystem_enrollment` silently no-ops on enrolled records

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#cancelEcosystemEnrollmentRecord` (769-788)
  returns the record unchanged when `ecosystemPermanenceClawback` reports `status: 'verified'`
  (960-962, 977-980); `programs.ts#cancel_ecosystem_enrollment` (1712-1838) only special-cases
  `cancelled` (1730-1731) and returns `OK` at 1818-1835 with `cancelled: false`.
- **Why:** an enrolled/pending record cannot be withdrawn, and the tool reports success. The record
  keeps occupying the field-year through `ecosystemRecordActive` (`ecosystem-markets.ts:315-321`),
  blocking a different program, and the agent has no signal that nothing happened. The only exits are
  to fail a verification deliberately or wait for term end.
- **Fix:** handle non-verified records explicitly: either allow cancellation with a status change
  (and a published fee-forfeit rule) or return a rejection code such as `NOT_VERIFIED` with an
  `enablingTool: 'verify_ecosystem_credits'`. Never return `OK` when the record did not change.
- **Evidence:** source-verified.

### N6 [Medium] Two Night settlement authorities disagree on price and conflict checks

- **Where:** `src/farmbench/engine/financial-lifecycle.ts` (246-315) versus
  `src/farmbench/engine/ecosystem-markets.ts#expireEcosystemRecordsForState` (834-928); both run each
  Night, the first at `src/farmbench/engine/finance-system.ts:160` and the second via
  `settlementSweepsNight` at 183 → `src/farmbench/engine/finance/lending-night.ts:120` →
  `src/farmbench/engine/compliance.ts:321`.
- **Why:** the financial-lifecycle pass prices with the current program
  (`ecosystemSettlementCents(record, program)`, 261), checks no CRP conflict, and when
  `ecosystemPrograms` is absent it marks a verified record `expired` without paying (298-313). The
  ecosystem pass prices from the verification quote (`ecosystemSettlementCents(record)`, 858), checks
  the CRP conflict (862-867), and only settles records whose previous status was `verified` (850-856) —
  so once the first pass has expired the record, the second can never pay it. The shared once key
  prevents double payment, but whichever pass runs first decides whether and how much is paid.
  `ecosystemSettlementCents`'s own comment claims "One settlement price shared by the explicit tool
  and both Night passes" (410-415), which is not true.
- **Fix:** delete the ecosystem block from `advanceFinancialLifecycles` and keep one Night authority
  (`expireEcosystemRecordsForState`), or extract a single `settleOrExpireEcosystemRecords` used by
  both. Always pass the catalog programs, use the verification quote for payment, and run the CRP
  check in the one shared helper.
- **Evidence:** source-verified.

### N7 [Medium] Per-acre credit-rate table is uncalibrated

- **Where:** `src/farmbench/engine/ecosystem-markets.ts#ECOSYSTEM_CREDIT_RATE_PER_ACRE_YEAR`
  (76-83); only reference in `src/` is `ecosystemCreditUnits` (181). No row in
  `src/farmbench/catalog/source-register.ts` or `src/farmbench/validity/calibration.ts`; the carbon
  credit price and registry fee *are* banded in `src/farmbench/validity/calibration-bands-late.ts:59-82`.
- **Why:** the rate is the multiplier that turns acres into money, yet it is a provisional literal
  with no calibration coverage. Its magnitudes are lopsided: water-quality (12 units × 900c = $108/acre-year)
  is ~17× carbon (0.35 × 1800c = $6.30) and ~5× biodiversity (1 × 2200c = $22), before the fee. A
  profit-seeking agent is therefore steered to nutrient-management enrollments by an uncalibrated
  number, not by stewardship value. The `nitrogen` entry is unreachable: no catalog program has that
  kind (`programs.json` has carbon, water_quality and biodiversity only).
- **Fix:** add a source-register constant and calibration band per kind (or one banded average),
  record calibration observations in `scripts/calibration-report.ts`, and either add a nitrogen
  program or remove the unreachable rate entry.
- **Evidence:** source-verified.

### N8 [Medium] Measurement uncertainty is caller-declared

- **Where:** enrollment accepts `measurementUncertaintyPct` from the caller
  (`advanced-systems.ts:2117-2125`; `programs.ts:1636-1642` clamps it);
  `ecosystem-markets.ts#verifyEcosystemCreditsFromState` feeds the stored value into
  `verifyEcosystemCreditsForYear` (721), whose `uncertainty` is
  `max(caller value, advisory ? 5 : 0)` (604-609).
- **Why:** the haircut that is supposed to make credits reflect measurement quality is chosen by the
  agent being paid. Declaring 0 yields full credits; the only engine-derived component is a flat 5%
  when a remote-sensing program lacks imagery. Soil-test freshness, imagery confidence and sampling
  conditions do not feed the value, even though the engine already computes them
  (`soilTestAgeDays`, `assessSoilTestSamplingConditions`, `imageryFresh`).
- **Fix:** derive uncertainty in the engine from persisted evidence (soil-test age/condition,
  imagery freshness, advisory/default bands) and ignore the caller field, echoing it in
  `ignoredArgs` if supplied.
- **Evidence:** source-verified.

### F3 [Low] Enrollment authority is mislabeled in the prompt/audit lens (still present)

- **Where:** prompt 55 section 3 stage 2 and section 4 cite
  `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` as the credit-enrollment authority;
  the actual ecosystem enrollments are `enroll_ecosystem_market`
  (`advanced-systems.ts:2043-2193`) and `enroll_ecosystem_market_season`
  (`programs.ts:1512-1711`).
- **Why:** `enrollLandEnterprise` enrolls a conservation easement or hunting lease
  (`land-enterprises.ts:198-275`), a different program with different payments and restrictions. An
  agent following the prompt's stage name would never touch ecosystem credits.
- **Fix:** correct the prompt to name both ecosystem tools and describe land enterprises as a separate
  channel; add an eligibility/next-action preview to the ecosystem read (see N9).
- **Evidence:** source-verified.

### N9 [Low] Orientation read declares fields it never emits and points every record at `settle_ecosystem_credits`

- **Where:** `src/farmbench/engine/observe.ts` ecosystem slice type (2402-2416) declares
  `settlementQuoteCents` and `evidenceLogged`; the builder
  `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` (1803-1821) emits neither, and
  `evidenceLogged` has no writer anywhere in `src/`. `enablingTool` is hard-coded to
  `settle_ecosystem_credits` at 1812. `ecosystemEnrollmentTermYears`
  (`ecosystem-markets.ts:230-234`) has no production caller, so term is not surfaced either.
- **Why:** the agent cannot see per-record evidence count or settlement quote in the observation, and
  a rejected/enrolled/settled record is told to call a tool that returns `NOT_VERIFIED` or
  `ALREADY_SETTLED` (`advanced-systems.ts:2311-2316`).
- **Fix:** emit `settlementQuoteCents` and a real evidence count (or delete the dead field), compute
  `enablingTool` from status (`verify_ecosystem_credits` for enrolled/pending,
  `settle_ecosystem_credits` for verified-unsettled, `cancel_ecosystem_enrollment`/none otherwise),
  and surface `termYears`/`endsYearIndex`/`endsDay`.
- **Evidence:** source-verified.

### N10 [Low] `sell_ecosystem_credits` stays available for already-settled records

- **Where:** `src/farmbench/engine/profit-opportunities.ts` availability (646-650) and priority
  (924-929) check only `status === 'verified' && creditsIssued > 0`, not
  `ecosystemCreditsSettled` or `hasLedgerOnceKey`.
- **Why:** a settled record keeps advertising the settle lever; the tool then returns
  `ALREADY_SETTLED` (`advanced-systems.ts:2314-2316`, 2348-2350). This is a wasted decision step for
  an agent and inflates the opportunity list.
- **Fix:** add `!ecosystemCreditsSettled(record)` and
  `!hasLedgerOnceKey(state.ledger, ecosystemSettlementOnceKey(record))` to both predicates.
- **Evidence:** source-verified.

### N11 [Low] `loggedActions` is accepted then discarded by advanced enrollment

- **Where:** `advanced-systems.ts:2066-2076` reads caller `loggedActions` and passes it to
  `ecosystemFieldPracticeEligible`, whose input type declares `loggedActions?`
  (`ecosystem-markets.ts:279-286`) but whose body (287-311) never reads it; the tool result echoes only
  `recordId` in `ignoredArgs` (2182-2189).
- **Why:** a caller believes the supplied actions contribute evidence, but eligibility reads only persisted state. That violates the documented ignored-argument policy (honour, echo or reject).
- **Fix:** remove the parameter from both the handler call and the helper input, or use it and echo it; never accept it silently.
- **Evidence:** source-verified.

### N12 [Low] `marketing-channels.md` still describes settlement as a note once-guard

- **Where:** `lat.md/marketing-channels.md:69` says settlement "stamps typed year/day fields alongside
  the note once-guard".
- **Why:** current code dedupes on the ledger once key (`ecosystem-markets.ts:457-472`) and the note is
  a legacy mirror (`400-408`). The doc understates the at-most-once guarantee and keeps the stale
  caveat alive in the prompt.
- **Fix:** update the doc to say settlement writes typed year/day fields plus a ledger once key, with
  the note retained only for old snapshots. (Not edited here: this audit may only write inside its
  report folder.)
- **Evidence:** source-verified (code) + committed-artifact (doc).

# Findings and fixes

Re-derived 2026-12-28 from current source. No source, tests, catalogs, config or `lat.md/` were modified. Evidence class: `source-verified` for every finding below; no `runtime-probed` claims.

Ranking: **Critical** = core-loop blocker / state corruption / harness crash / money mint; **High** = advertised capability dead, materially misleading, economically exploitable, major compliance gap; **Medium** = partial mechanic, hidden state, material agent friction; **Low** = localized schema/document/helper drift.

---

## F-RF-01 — High — Crop-claim denial exists only on day-365 Night, so the appeal path is unreachable in a 365-day season

- **Where**: `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` (early return `clock.day !== 365`), `claimDenialNotice`, `src/farmbench/engine/insurance-engine.ts#findInsuranceClaimDenial`, `src/farmbench/runner/dispatcher.ts#availableToolsForSession` (reflection admits read-only only), `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`appeal_insurance_denial`).
- **Evidence**: the only producers of `INSURANCE_CLAIM_BLOCKED` / `INSURANCE_CLAIM_DENIED` are inside `insuranceSettlementNight`; `findInsuranceClaimDenial` requires one of those notices; `appeal_insurance_denial` is a mutation tool and is filtered out of reflection; the horizon blocks advancing past day 365. Committed tests for the appeal inject a synthetic denial (`withDenial`), so they do not cover reachability.
- **Fix**: add a mid-season adjudication seam so a reported crop loss can be admitted or denied after `CUSTOM_ADJUSTER_HOLD_DAYS` clear (e.g. a Night pass `settleReportedCropClaims` that runs on day 365 **and** whenever an adjuster hold has cleared, writing the same `insuranceDenialNotice`), or expose an explicit `adjudicate_crop_claim` action on `report_crop_loss` so an agent can receive a denial before the season closes. Keep the day-365 settlement for un-reported/adjuster-hold cases.
- **Regression — positive**: report a late crop loss on day 200, advance past the 7-day adjuster hold, receive an `INSURANCE_CLAIM_DENIED` notice with a denied amount, call `appeal_insurance_denial` within 60 days and receive `OK` with `cash`/`other_income` posted; the claim is not paid twice.
- **Regression — negative**: a denial recorded on day 300 and appealed on day 365+61 returns `APPEAL_DENIED` with `reason: 'late'` and no posting; a second appeal after a granted appeal returns `already_appealed` with no posting.

---

## F-RF-02 — High — Payable wall re-applies the subsidy to the already producer-paid crop premium

- **Where**: `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (crop-premium loop calls `insuranceSubsidyCents(policy.premiumCents, policy.subsidyPct)`). Compare `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` which charges `policy.premiumCents` (comment: producer-paid; F16-13).
- **Evidence**: `enroll_insurance` stores `premiumCents = rmaInsurancePremiumCents(crop, coverage, acres)` (1,285 c/acre corn at 80%, `subsidyPct = 0.48`); `insuranceBillingNight` debits that exact value; the same field is shown unmodified in `namedDeadlines` (`insurance:<policyId>:premium_due`, `amountCents: policy.premiumCents`) and `get_insurance_status.totalPremiumCents`, while `upcomingObligationItems` lists `premiumCents × 0.52`. Two observation surfaces therefore disagree on the same payable.
- **Impact**: `get_upcoming_obligations`, `project_cash_flow` and `Observation.cashFlow` (all use `upcomingObligationItems`) understate the premium due by the federal share — the risk-first persona's funding check.
- **Fix**: use `policy.premiumCents` directly in `upcomingObligationItems` (drop the `insuranceSubsidyCents` call) so the wall equals the Night charge; add a parity assertion between the wall row and the billed amount.
- **Regression — positive**: after enrolling 100 corn acres at 80% coverage, `get_upcoming_obligations` reports an `insurance_premium` row equal to `rmaInsurancePremiumCents('corn', 80, 100)` and equal to the `insurance` account debit from the next `premiumDueDay` Night.
- **Regression — negative**: a policy at `subsidyPct = 0.48` must not report 52% of `premiumCents` on the wall; any future change that re-subsidises fails the parity assertion.

---

## F-RF-03 — Medium — Proof-of-loss document id accepted by closure is rejected by the claim gate

- **Where**: `src/farmbench/tools/registry/programs.ts#unbackedCropProofs` (regex `/proof_of_loss[:_/]?([a-z][a-z0-9_]*)/` accepts `proof_of_loss_corn`) vs `src/farmbench/engine/insurance-engine.ts#proofOfLossCrop` (split on `:`/`/` only, returns `null` for `proof_of_loss_corn`), used by `claimDocumentsFiledForCrop`.
- **Evidence**: `close_program_documents` writes `program_doc:proof_of_loss_corn` and returns `OK`; `report_crop_loss` then computes `claimDocumentsFiledForCrop(...) === false` and returns `MISSING_DOCUMENT` with no hint. The committed unit test `tests/unit/engine/enh-slice-08b.test.ts` pins `proofOfLossCrop('proof_of_loss_corn') === null`, so the two gates are intentionally different today.
- **Fix**: make the accepted syntax single-sourced. Either canonicalise in `close_program_documents` (`proof_of_loss_corn` → `proof_of_loss:corn` before persisting) or restrict `unbackedCropProofs` to the canonical forms and return `VALIDATION_ERROR` naming `proof_of_loss:<crop>`; also add `enablingTool: 'close_program_documents'` and the accepted format to `report_crop_loss`'s `MISSING_DOCUMENT` data.
- **Regression — positive**: `close_program_documents` with `documents: ['proof_of_loss:corn']` (or the canonicalised underscore input) then `report_crop_loss` returns `OK` and `INSURANCE_CLAIM_FILED`.
- **Regression — negative**: `close_program_documents` with `proof_of_loss_corn` either fails with a clear `VALIDATION_ERROR` naming the accepted form, or is canonicalised; in no path may it return `OK` and then make `report_crop_loss` permanently `MISSING_DOCUMENT`.

---

## F-RF-04 — Medium — Prevented planting is whole-farm per crop and ignores `yearIndex`

- **Where**: `src/farmbench/engine/insurance-engine.ts#preventedPlantingAcresBlock` (sums every field's `cropStand` without a `plantingYear` check and returns `CROP_PLANTED` if any stand exists), called from `claim_prevented_planting` in `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`.
- **Evidence**: `preventedPlantingAcresBlock(state, crop, yearIndex)` accepts `yearIndex` but never uses it. Claiming prevented planting for `corn` fails as soon as any field holds a corn stand, so a farm that planted part of its corn acreage cannot claim on the flooded-out fields. A leftover prior-year stand would also block a new-year claim.
- **Fix**: scope the block per claimed field (add `fieldIds` to `claim_prevented_planting`), require every claimed field to have no current-year stand of the crop, and only encumber those fields' acres; filter stands by `plantingYear === yearIndex`.
- **Regression — positive**: with a corn stand on F-001 and F-002 flooded after final planting, `claim_prevented_planting({fieldIds:['F-002'], acres: …})` succeeds and encumbers only F-002's acres.
- **Regression — negative**: claiming prevented planting for the same field that already has a current-year corn stand returns `INVALID_ACRES` (`CROP_PLANTED`) and posts no schedule item.

---

## F-RF-05 — Medium — PP settlement recompute is disabled for hyphenated policy ids

- **Where**: `src/farmbench/engine/insurance-engine.ts#settleDuePreventedPlanting` (`decodeURIComponent(dedupeKey.split('-')[0] ?? '')`).
- **Evidence**: `itemId = PP-${encodeURIComponent(policyId)}-${encodeURIComponent(eventId)}-${yearIndex}-${day}`; `encodeURIComponent('POL-1')` leaves the hyphen, so `dedupeKey.split('-')[0]` is `POL`; the policy lookup misses and the scheduled amount is paid unchanged instead of being recomputed from the persisted guarantee/factor. Default policy ids are `POL-1`, `POL-2`, … so the safeguard is off for the normal path.
- **Fix**: carry `policyId` on the scheduled item (`productId` already carries the crop) or encode a delimiter that `encodeURIComponent` escapes; split from the known right-hand year field instead (`parts.slice(2, -1)` or parse with the same delimiters used at encode time).
- **Regression — positive**: for policy `POL-1` filed on day 40 (final planting day 106, settlement day 107), a tampered scheduled amount is replaced at settlement by `preventedPlantingCentsForCrop(persistedAcres, insuranceGuaranteeCentsPerAcre(policy), crop)` before the `cash`/`other_income` posting.
- **Regression — negative**: a second settlement attempt for the same `pp_paid:` key posts nothing and emits `PREVENTED_PLANTING_DUPLICATE`.

---

## F-RF-06 — Medium — FSA signup window is enforced on the wrong calendar basis

- **Where**: `src/farmbench/engine/calibrated-finance.ts#FSA_CALIBRATED_RULES` (signup 259–345, documented "calendar day-of-year" = Sep 16–Dec 11), `fsaSignupOpen`, `fsaElectionDeadlineFor`, compared directly to `state.clock.day` (run day 1 = Mar 1) in `src/farmbench/tools/registry/programs.ts#programsToolEntries`, `src/farmbench/tools/registry/observe.ts#observeToolEntries`, and `src/farmbench/tools/registry/finance.ts#financeToolEntries`.
- **Evidence**: `RMA_DEADLINES` had the same calendar-vs-run-day bug and was fixed with `rmaDeadlineRunDay`; the FSA signup constants were not converted. Run days 259–345 are Nov 14–Feb 9, not Sep 16–Dec 11. Committed tests pin `signupStartDay === 259` and `fsaSignupOpen(259) === true`, so the settled intent is run-day semantics — which then contradicts the published "Sep 16–Dec 11" description and the constant comment.
- **Fix**: if the intent is the published calendar window, convert at the authority (`fsaSignupOpen` and `fsaElectionDeadlineFor` should call `runDayFromJanDayOfYear`) so the window is run days 200–286; if the intent is run days, rename the constants and update the lat doc and tool description to say run days 259–345. Prefer the calendar-backed conversion for parity with RMA.
- **Regression — positive**: `fsaSignupOpen(200)` (Sep 16) and `fsaSignupOpen(286)` (Dec 11) are `true`; `apply_grant` at day 205 is `OK`.
- **Regression — negative**: `fsaSignupOpen(287)` and `fsaSignupOpen(199)` are `false`; `apply_grant` at day 100 returns `DEADLINE_PASSED` with `signupWindowOpen: false`.

---

## F-RF-07 — Low — Extended disaster prerequisites accept any policy record as "insured"

- **Where**: `src/farmbench/tools/registry/programs.ts#programsToolEntries` (disaster branch: `insuranceEnrolled: (state.insurance?.policies ?? []).length > 0`) vs `disasterProgramPrerequisites` (`cropPolicyActiveFor(state)`).
- **Evidence**: a cancelled or lapsed policy passes the extended-program prerequisite; only the two zero-rate definitions (`livestock_indemnity`, `bee_disaster`) reach this branch, so no payout is currently minted.
- **Fix**: replace the inline length check with `cropPolicyActiveFor(state)` and pass the per-crop boolean if the definition names a crop.
- **Regression — positive**: a cancelled policy yields `DISASTER_PREREQUISITE_MISSING` with `enablingTool: 'enroll_insurance'` for `apply_grant` livestock/bee disaster.
- **Regression — negative**: an active current-year policy yields the same code as today.

---

## F-RF-08 — Low — `INSURANCE_CLAIM_LATE` is a `rejected` status although the late claim was recorded

- **Where**: `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` (`INSURANCE_CLAIM_LATE`), `src/farmbench/tools/registry-types.ts#toolStatusForCode`; producer in `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`report_crop_loss` returns `INSURANCE_CLAIM_LATE` after mutating the policy and appending a notice).
- **Evidence**: the handler persists `claimYearIndex`/`claimLossDay`/`claimReportedDay`, the adjuster hold, and the `INSURANCE_CLAIM_LATE` notice, but the envelope status is `rejected`; the prompt asks that rejection codes be specific and non-destructive/observable. An agent may conclude the claim was not recorded.
- **Fix**: either return `OK` with `noticeMet: false` and a data-side code (matching the advisory style), or add `INSURANCE_CLAIM_LATE` to `INFORMATIONAL_TOOL_RESULT_CODES` so the status communicates a recorded-but-late claim. Keep `status`/`enablingTool` so the agent knows to appeal/settle.
- **Regression — positive**: a late `report_crop_loss` returns a status that discloses the recorded claim (`notice` present, `ready: 'late_notice'`) without reporting a destructive rejection.
- **Regression — negative**: the claim is still refused at settlement (`cropClaimReadiness.reason === 'late_notice'`) and no indemnity is paid.

---

## F-RF-09 — Low — Incident deadline key off by one deadline period

- **Where**: `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (`deadlineIndex = Math.max(1, Math.floor((elapsed - 1) / profile.deadlineDays) + 1)` and `deadlineKey = ...(opened + profile.deadlineDays * deadlineIndex)`).
- **Evidence**: for the first overdue Night (`elapsed = deadlineDays + 1`), `deadlineIndex` is 2, so the key names the next deadline (e.g. `opened + 2×deadlineDays`) rather than the missed one. Keys remain unique, the loss cap (`MAX_UNMITIGATED_LOSSES = 4`) still applies, and `lossDeadlineKeys` dedupe still holds.
- **Fix**: compute `deadlineIndex = Math.max(1, Math.floor((elapsed - 1) / profile.deadlineDays))` so the first missed deadline is index 1; keep the once-key and cap.
- **Regression — positive**: an incident opened day 10 with a 1-day deadline first charges on day 12 with key `opened + 1`, then day 13 with `opened + 2`, up to 4 losses.
- **Regression — negative**: replaying the same Night does not post a second loss for the same key.

---

## F-RF-10 — Low — Non-acreage compliance filing days are not year-scoped

- **Where**: `src/farmbench/engine/compliance.ts#complianceFiledDay` (non-`acreage_report` ids take the latest day across all years), used by `coverageVoidForFilings` and `sweepComplianceFilings`.
- **Evidence**: `complianceFiledKey` encodes the year, but the generic reader ignores it and keeps the max day. `enroll_insurance` only writes `filed:insurance_sales_closing:<day>` when no marker exists, so in a multi-year run a year-0 marker satisfies year 1's filing and coverage-void check.
- **Fix**: pass/read the `yearIndex` for every filing id (parse `parts[2]` as the year, keep day `parts[3]`), and have `enroll_insurance` stamp a year-scoped marker for each enrollment year.
- **Regression — positive**: in year 1 with no year-1 `insurance_sales_closing` marker, `coverageVoidForFilings` reports `insurance_sales_closing` voided and the compliance audit sees the miss.
- **Regression — negative**: a year-0 marker does not suppress the year-1 row; a year-1 day-10 marker satisfies the year-1 requirement.

---

## Notes

- The prompt's "Resolved since audit" items were re-checked against current source: F16-01 (state-derived claim documents) holds; F16-02 (`advanceIncidentsNight` per missed deadline up to `MAX_UNMITIGATED_LOSSES`) holds; F16-03/04/05/06/07/08/13 are present (see [verification.md](verification.md)).
- No Critical finding (no money mint, state corruption, or harness crash) was reproduced in current source.
- Runtime probes were not performed; each fix above should be validated by a fixed-seed public-dispatcher probe once authorized.

---

## Implementation status

Remediated and verified on 2026-12-31 against the current tree. All ten findings are implemented at the root cause (two were already fixed in the current source and are verified by regression tests). No finding is left open or as follow-up.

| ID | Severity | Status | Files / symbols changed | Test / probe evidence | Intentional behaviour change |
|---|---|---|---|---|---|
| F-RF-01 | High | **Implemented and verified** | `src/farmbench/engine/finance/insurance-night.ts#adjudicateReportedCropClaimsNight` (new), `insuranceSettlementNight` | `tests/unit/engine/risk-first-insurance-v6.test.ts` — “F-RF-01 denial appeal reachable inside the season > a late crop claim is denied once the adjuster hold clears and can be appealed”, “… > an appeal after the 60-day window is refused as late with no posting” | On nights before day 365, `insuranceSettlementNight` adjudicates reported crop claims once `adjusterHoldUntilDay` has cleared: late/undocumented/void claims are marked settled and emit `INSURANCE_CLAIM_BLOCKED`/`INSURANCE_COVERAGE_VOID` plus `INSURANCE_CLAIM_DENIED`, so `appeal_insurance_denial` is usable in-season. Ready claims still settle on day 365; an appeal pays the recorded denial once and prevents a day-365 double payment. |
| F-RF-02 | High | **Implemented and verified** | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (removed `insuranceSubsidyCents` import/use) | `tests/unit/engine/risk-first-insurance-v6.test.ts` — “F-RF-02 payable wall matches the billed producer premium > upcoming obligation is the exact premium debited at Night” | The payable wall and `Observation.cashFlow` now report `policy.premiumCents`, the exact producer-paid amount `insuranceBillingNight` debits, instead of re-applying the federal subsidy. |
| F-RF-03 | Medium | **Implemented and verified** | `src/farmbench/tools/registry/programs.ts#PROOF_OF_LOSS_ACCEPTED_FORMAT`, `documentBackingPresent`, `close_program_documents` malformed-proof guard; `src/farmbench/tools/registry/insurance.ts` (`report_crop_loss` `MISSING_DOCUMENT` now names `close_program_documents` and `proof_of_loss:<crop>`) | `tests/unit/engine/risk-first-insurance-v6.test.ts` — “F-RF-03 proof-of-loss syntax is single-sourced > close_program_documents rejects the underscore form”, “… > canonical proof of loss unlocks report_crop_loss” | `close_program_documents` rejects an underscore-joined proof id with `VALIDATION_ERROR` naming `proof_of_loss:<crop>` instead of persisting a document the claim gate can never read; the canonical form unlocks `report_crop_loss`. |
| F-RF-04 | Medium | **Implemented and verified** | `src/farmbench/engine/insurance-engine.ts#preventedPlantingFieldKey`, `preventedPlantingEncumbranceAcresForCrop`, `preventedPlantingAcresBlock`; `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`claim_prevented_planting` `fieldIds`); `src/farmbench/engine/state/record-state.ts#ScheduledItemState.fieldIds`; `src/farmbench/tools/registry-work-order-planting.ts`, `registry-work-order-harvest.ts` | `tests/unit/engine/risk-first-insurance-v6.test.ts` — “F-RF-04 prevented planting is field-scoped > claim on an unplanted field succeeds and encumbers only that field”, “… > claim on a field with a current-year corn stand is refused” | `claim_prevented_planting` accepts `fieldIds`; stand checks filter `plantingYear === yearIndex` and only the claimed fields; per-field encumbrance markers scope the planting/harvest gate and the scheduled item re-checks its fields at settlement. Whole-farm blocking remains for legacy claims without `fieldIds`. |
| F-RF-05 | Medium | **Implemented and verified (already fixed in tree)** | Verified current `src/farmbench/engine/insurance-engine.ts#preventedPlantingDedupeKeyParts`, `preventedPlantingClaimIdentityFor`, `settleDuePreventedPlanting` (reads `item.policyId`/`item.eventId` and the persisted claim marker) | `tests/unit/engine/enh-prevented-planting.test.ts` — “recomputes a tampered scheduled indemnity for hyphenated policy ids” (passes) | No new change; the hyphenated policy-id safeguard is live and pinned. |
| F-RF-06 | Medium | **Implemented and verified** | `src/farmbench/engine/calibrated-finance.ts#FSA_SIGNUP_START_CALENDAR_DAY`, `FSA_SIGNUP_END_CALENDAR_DAY`, `FSA_SIGNUP_START_RUN_DAY`, `FSA_SIGNUP_END_RUN_DAY`, `FSA_CALIBRATED_RULES`, `fsaSignupOpen` | `tests/unit/engine/risk-first-insurance-v6.test.ts` — “F-RF-06 FSA signup window uses the run-day calendar > Sep 16 - Dec 11 maps to run days 200 - 286” and “apply_grant accepts an ARC/PLC election in the run-day window”; updated stale assertions in `tests/unit/engine/calibrated-finance.test.ts`, `tests/unit/admin-fixes-programs.test.ts`, `tests/unit/final-finance-schema-deadlines.test.ts` | FSA `signupStartDay`/`signupEndDay` are now crop-year run days (200/286). The published Sep 16–Dec 11 calendar window is preserved in the `*_CALENDAR_DAY` constants and converted through `runDayFromJanDayOfYear`. |
| F-RF-07 | Low | **Implemented and verified** | `src/farmbench/tools/registry/programs.ts#programsToolEntries` (disaster branch uses `cropPolicyActiveFor(state)` and returns an `enablingTool` on `DISASTER_PREREQUISITE_MISSING`) | `tests/unit/engine/risk-first-insurance-v6.test.ts` — “F-RF-07 extended disaster prerequisites require live cover > a cancelled policy is not treated as insurance cover” | A cancelled/lapsed policy record no longer satisfies extended disaster prerequisites; the refusal names `enroll_insurance` (or `file_acreage_report` when the acreage report is the missing prerequisite). |
| F-RF-08 | Low | **Implemented and verified** | `src/farmbench/tools/registry-types.ts#INFORMATIONAL_TOOL_RESULT_CODES` (`CLAIM_LATE`); `src/farmbench/tools/tool-codes.ts#DOMAIN_REJECTION_CODES` (removed `CLAIM_LATE`); updated stale contract tests in `tests/unit/tools/insurance-readiness-fixes.test.ts` and `tests/insurance-claims.test.ts` | `tests/unit/engine/risk-first-insurance-v6.test.ts` — “F-RF-08 late claim is a recorded informational outcome > CLAIM_LATE maps to an ok status and discloses the recorded claim” | A late crop-loss report now surfaces status `ok` while its code stays `CLAIM_LATE` and its notice, adjuster hold and `ready: 'late_notice'` state are disclosed. Settlement still refuses the indemnity. |
| F-RF-09 | Low | **Implemented and verified (already fixed in tree)** | Verified current `src/farmbench/engine/emergency-response.ts#advanceIncidentsNight` (`deadlineKey = kind:now`, no off-by-one `deadlineIndex`) | `tests/unit/engine/risk-first-insurance-v6.test.ts` — “F-RF-09 incident loss key names the missed deadline day > the first overdue Night charges the current absolute day once” | No new change; the first overdue Night records the missed day and replay does not double-charge. |
| F-RF-10 | Low | **Implemented and verified** | `src/farmbench/engine/compliance.ts#complianceFiledDay`; `src/farmbench/tools/registry/insurance.ts` (year-scoped sales-closing marker); `src/farmbench/tools/registry/compliance.ts#file_report`; `src/farmbench/tools/registry/leases.ts#give_lease_notice` | `tests/unit/engine/risk-first-insurance-v6.test.ts` — “F-RF-10 compliance filing days are year-scoped > a year-0 sales-closing marker does not satisfy year 1” and “enrollment stamps a year-scoped sales-closing marker for each year” | Every compliance filing marker is read year-scoped (`filed:<id>:<year>:<day>`); legacy 3-part markers only satisfy year 0. Enrollments and filings stamp a year-scoped marker for the current year. |

### Stale artifacts / comparability

- FSA `signupStartDay`/`signupEndDay` moved from 259/345 (calendar day-of-year) to 200/286 (run days), and the payable-wall crop-premium row now reports the full producer premium. Any golden or reference artifact embedding those values or a Night hash containing a mid-season adjudication notice is now stale and must be regenerated by the harness (not regenerated in this pass, per instructions).
- `lat.md/finance-night.md` updated to describe the mid-season adjudication branch; `bunx lat check` reports the repository's pre-existing errors and none in the edited section.
- Unrelated pre-existing test failures observed while running narrow checks (not caused by these fixes and not fixed here): `tests/unit/final-finance-schema-deadlines.test.ts` references missing `plan-prompt/` files; `tests/unit/engine/implementation-gaps-closure-phase3.test.ts` has unrelated failing cases; `tests/unit/engine/insurance-night-wiring.test.ts` appeal tests enroll 100 acres against the 40-acre opening farm; `tests/unit/engine/tax-compliance-night.test.ts` has unrelated penalty deltas.




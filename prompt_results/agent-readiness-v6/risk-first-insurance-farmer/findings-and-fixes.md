# Findings and fixes — risk-first insurance farmer (16)

All source-verified against current code unless labelled. Severity per prompt §6. Prior IDs are historical leads (see README).

## F16-AUD-01 — High — `enroll_insurance` schema requires `crop` for cancel/renew
- Evidence: `src/farmbench/tools/registry.ts#REQUIRED_TOOL_ARGS` sets `enroll_insurance: [['crop']]` unconditionally (L366); committed schema `docs/reference/tools/insurance.json` allOf requires crop. Handler cancel/renew branches in `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` never read `crop`; tool description instructs “Pass action=cancel with policyId”. Dispatcher validation (`runner/tool-validation.ts#validateToolArgs`) rejects before handler.
- Fix: in `registry.ts`, remove `enroll_insurance` from `REQUIRED_TOOL_ARGS` and add a `CONDITIONAL_REQUIRED_TOOL_ARGS` rule requiring `crop` only when `action`/`verb` is absent or `enroll`; regenerate tool schemas/manifest.
- Regression (+): `enroll_insurance {action:'cancel', policyId}` and `{action:'renew', policyId}` reach handler (OK/UNKNOWN_POLICY), no crop needed. (−): plain enroll with an unsupported crop still returns `UNSUPPORTED_CROP`; enroll with no crop uses documented corn default or a conditional VALIDATION_ERROR naming `/crop` — whichever behaviour is chosen, assert it explicitly.

## F16-AUD-02 — High — Crop-loss timing is caller-forgeable (`lossDay` unanchored)
- Evidence: `insurance.ts#insuranceToolEntries` (`report_crop_loss`) takes caller `lossDay` (≤ today, ≥ coverageStartDay) with no event linkage; `insurance-engine.ts#reportCropLossNotice` computes 72h timeliness from that pair. Documents are state-derived (closed F16-01) but proof-of-loss filing (`programs.ts#close_program_documents` via `unbackedCropProofs`) requires only *some* current-year field event, not one on/near lossDay. A loss 10 days old can be reported with lossDay=today−2 and pass `cropClaimReadiness` at day 365.
- Fix: in `report_crop_loss` handler + `#reportCropLossNotice`, require `eventId` (or derive lossDay) matching a recorded field event for the policy crop covering the claimed lossDay and coverage window — mirror `disasterEventActiveOnDay` logic; echo caller lossDay in `ignoredArgs` when overridden.
- Regression (+): timely claim tied to a real field event on lossDay → `INSURANCE_CLAIM_FILED`, ready after hold. (−): lossDay with no covering event, or event day >3d before report → `INSURANCE_CLAIM_LATE`/PRECONDITION_FAILED and no readiness at settlement.

## F16-AUD-03 — Medium — Non-crop asset-fallback pays book-value losses with no loss record event; disaster filing anchor is caller-authored and overwritable
- Evidence: (a) `non-crop-insurance.ts#deriveNonCropLossCents` asset fallback returns `min(bookValue, sumInsured)` for any insured owned asset; `resolveNonCropLoss` accepts it with no incident/event. (b) `tools/registry/logistics.ts#file_disaster_aid_documents` accepts caller lossDay/acres/documents (event-active and farm-acres caps only); `disaster-aid.ts#recordAidFiling` silently replaces the prior filing for event+year.
- Fix: (a) in `#deriveNonCropLossCents`, require incident/event evidence for a payout (keep asset value as the *cap*, not the loss); read-only `get_non_crop_insurance` may keep the quote but must label `lossSource:'asset_quote_only'`. (b) in `#recordAidFiling`/`file_disaster_aid_documents`, return `ALREADY_FILED` on re-file for same event+year (or version filings and claim against the first), and cap acres by the specific field/pasture acres when fieldId is in scope.
- Regression (+): incident-backed non-crop claim pays capped amount; disaster claim against first filing pays. (−): asset-only non-crop claim → `NO_LOSS_RECORD`; second disaster filing with larger acres → `ALREADY_FILED`, claim still uses first filing acres.

## F16-AUD-04 — Medium — Disaster-aid 45-day lag is capped at day 365, shortening late-year receipts
- Evidence: `disaster-aid.ts#evaluateDisasterAid` returns `dueDay: Math.min(365, reportedDay + 45)` (L507); registry wrap logic (`disaster-aid.ts` registry L266-268) therefore never rolls to next year.
- Fix: return uncapped `reportedDay + DISASTER_AID_LAG_DAYS` from `#evaluateDisasterAid`; existing registry wrapping computes dueDay/dueYearIndex; ensure `grantReceiptsNight` equality match still fires on the wrapped date.
- Regression (+): claim reported day 340 → due next year day 20, cash posts then. (−): claim reported day 10 → due day 55 same year (unchanged); assert no receipt before due date in both.

## F16-AUD-05 — Low — Incident deadline observability inconsistent; unmitigated loss silently caps at 4 (residual of historical F16-02)
- Evidence: historical lead said one charge then escalate with no recurrence — now superseded: `emergency-response.ts#advanceIncidentsNight` uses `lossDeadlineKeys`/`lossCount` ≤ `MAX_UNMITIGATED_LOSSES=4`. Residuals: `respondToIncident` returns `deadlineDay = clock.day + deadlineDays` (renews per action) while `#incidentAlerts` returns `openedDay + deadlineDays` (stale); after 4 losses an overdue incident still alerts but accrues nothing; `MAX_INCIDENTS=12` has no eviction.
- Fix: in `#respondToIncident` return the incident's absolute deadline (`openedYearIndex*365+openedDay+deadlineDays`, wrapped for display) matching `#incidentAlerts`; add `lossesCapped:true`/`nextLossDay:null` to alerts+status after cap; evict contained incidents before refusing new opens in `#openIncident`.
- Regression (+): open flood, respond next day → result deadlineDay equals alert deadlineDay. (−): leave incident overdue >4 deadlines → exactly 4 loss postings, status exposes capped flag, containment still possible.

## F16-AUD-06 — Medium — `complete_upkeep` has no funds gate and charges a default cash wage with no crew; upkeep ledger is caller-authored
- Evidence: `finance.ts#complete_upkeep` posts labour+materials to cash with no `cashCents` check (contrast `pay_payroll`, `respondToIncident`); wage = first employed worker else 1800¢/h. `finance.ts#defer_upkeep` creates items from caller category/hours/cost/debtPoints.
- Fix: in `#complete_upkeep`, return `INSUFFICIENT_FUNDS` when cash < total (item stays deferred) or route shortfall via `postUncoveredObligation`; price labour only from an employed/assigned worker (owner hours → labour debit without cash credit, or require crew). In `#defer_upkeep`, restrict creation to completing system-generated items (require existing itemId) unless a catalog category supplies hours/cost/debtPoints.
- Regression (+): funded completion posts once, debt clears. (−): cash < total → `INSUFFICIENT_FUNDS`, item still deferred, ledger unchanged; `defer_upkeep` with invented itemId+debtPoints → rejection.

## F16-AUD-07 — Low — `get_fsa_payment` calculator mode returns caller-derived “payment” indistinguishable from entitlement
- Evidence: `finance.ts#get_fsa_payment` non-ARC branch computes `fsaPaymentCents(caller baseAcres, caller rate, caller enrolled)` and returns `paymentCents` with no mode/ignoredArgs disclosure. Read-only (no mint), but a defensive agent can mistake it for a receivable.
- Fix: in `#get_fsa_payment`, label calculator output `mode:'calculator_hypothetical'` with `ignoredArgs:['baseAcres','paymentRateCentsPerAcre','enrolled']` and `entitlementCents:null`, or remove the branch.
- Regression (+): ARC/PLC mode output unchanged. (−): calculator args now explicitly flagged hypothetical; no receivable valuation presented as entitlement.

## F16-AUD-08 — Low — Payable wall overstates crop/non-crop premiums (ignores coverage year, billed marker, lapse year)
- Evidence: `finance/obligations-night.ts#upcomingObligationItems` L150-161 pushes every crop policy premium when `day ≤ premiumDueDay` regardless of `coverageYearIndex/premiumBilledYearIndex/status`; L163-186 non-crop push calls `policyActive` without yearContext. Billing paths (`insuranceBillingNight`, `settleDueNonCropPremiums`) skip those cases, so wall ≠ postings.
- Fix: mirror billing predicates in `#upcomingObligationItems` (current coverage year, not billed, year-context lapse check).
- Regression (+): current unbilled policy premium appears once. (−): prior-year/cancelled/already-billed policy and lapsed non-crop policy produce no premium item.

## F16-AUD-09 — High (economic) — Disaster recovery cap evadable via empty `policy.fields` + field-specific claim
- Evidence: `disaster-aid.ts#insuredRecoveryCentsForEvent` skips a settled policy when `fieldId !== undefined && !policy.fields.includes(fieldId)`. `enroll_insurance` accepts `fields` as arbitrary caller strings defaulting to `[]` (`insurance.ts` enroll). Enroll with `fields:[]`, settle a crop indemnity for an event, then `claim_disaster_aid` with a fieldId → prior insured recovery counted as 0 → aid pays up to cap on top of indemnity for the same event/field.
- Fix: in `#insuredRecoveryCentsForEvent`, treat empty `policy.fields` as farm-wide (count recovery); and/or in enroll handler default/validate `fields` against real field ids. Prefer both defences.
- Regression (+): settled policy with fields=[F1], disaster claim fieldId=F1 → payment reduced by settledCents. (−): empty-fields policy, same-event field claim → recovery still counted (cap enforced); different-event recovery not counted.

## F16-AUD-10 — Low — `pay_payroll` syncs cash by subtraction instead of ledger balance
- Evidence: `labor-payroll.ts#pay_payroll` sets `cashCents: state.finance.cashCents - totalCents` while peer handlers use `accountBalanceCents(ledger,'cash')`; any pre-existing ledger/finance drift is preserved rather than healed and can fail the next invariant tick.
- Fix: use `accountBalanceCents(ledger,'cash')` in `#pay_payroll`.
- Regression (+): normal payroll cash equals ledger cash balance. (−): seeded drifted fixture → post-call cash equals ledger balance (or a typed invariant rejection, per chosen policy).

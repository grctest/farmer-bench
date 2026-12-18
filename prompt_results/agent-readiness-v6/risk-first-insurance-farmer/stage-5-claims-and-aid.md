# Stage 5 - Claims and aid

Recover from losses: `report_crop_loss`, `claim_prevented_planting`,
`appeal_insurance_denial`, `claim_non_crop_loss`, `claim_disaster_aid`, `apply_grant`.

Header: seed `--seed 1` (probe convention), ruleset `realism_v1`, opening `standard`,
horizon 365 days / 1,460 ticks. Probe status: **not re-probed** (source-only audit).

## Trace

| Public tool/action | Registration and availability | Handler and engine mutation | Night/scheduler caller | Persisted state and invariant | Observation/alert | Ledger/NAV |
|---|---|---|---|---|---|---|
| `report_crop_loss` | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` order 23.2, phase `M/A/E`. Aliases `lotId`/`lot_id`. | `insurance.ts:421-683`. Requires a known policy, not cancelled, current coverage year, no existing claim this year; validates a lot through `insuranceOutletLotDecision`; `lossDay` defaults to the caller's current day; `reportedDay` is forced to the current day; requires a filed acreage report and proof-of-loss (`claimDocumentsFiledForCrop`); writes the claim through `reportCropLossNotice` and one `INSURANCE_CLAIM_FILED`/`INSURANCE_CLAIM_LATE` notice. | Settlement reads the claim at day 365 Night (`insurance-night.ts#insuranceSettlementNight`). | Policy claim clock (`claimYearIndex`, `claimLossDay`, `claimReportedDay`, `claimNoticeMet`, `adjusterHoldUntilDay`, `claimDocumentsComplete`); `assertInsuranceState` requires the paired clock and bounded hold. | Result publishes notice days, timeliness reason, Dec 10 cutoff, hold day, readiness. Notice code maps to the claim workflow. | No posting. |
| `claim_prevented_planting` | `insurance.ts#insuranceToolEntries` order 23.5, phase `M/A/E`. Aliases `eventId`/`event`. | `insurance.ts:695-938`. Requires a real policy, a current-year active catalog event in `PREVENTED_PLANTING_EVENT_IDS`, event start ≤ final planting day, Dec 10 cutoff, policy in force on the event day, positive acres, a filed acreage report, acres ≤ filed and insured, no stand/harvest of the crop, and remaining shared/policy acreage. Schedules a `prevented_planting_payment` item due **the same day** and stamps `pp_claim:`, `pp_acres:`, `pp_claimed:`, `pp_policy:` funds keys. | `src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight` line 113 calls `settleDuePreventedPlanting` (`insurance-engine.ts:654-800`) each Night. | Funds markers plus the scheduled item; the engine re-checks unplanted acres at settlement and stamps `pp_paid:` after paying. Invariant: no positive `settledCents` without a covered claim; the PP item is not tied to the policy's `settledYear`. | Result publishes guarantee, factor, final planting day, Dec 10 cutoff, force-majeure copy, indemnity and ignored overrides. | `settleDuePreventedPlanting` debits `cash`, credits `other_income` for the full indemnity. |
| `appeal_insurance_denial` | `insurance.ts#insuranceToolEntries` order 23.6, phase `M/A/E`. Aliases `claimId`/`noticeId`. | `insurance.ts:950-1104`. Finds an authoritative recorded denial for the policy/year (caller id may only narrow), refuses an already-granted appeal, runs `insuranceAppealDecision` (60-day window from loss day, evidence complete), and on success posts the denied amount to cash/other_income with an `INSURANCE_APPEAL_GRANTED` notice. Caller amount/day/evidence overrides are ignored and echoed. | Denial notices are produced only by `insuranceSettlementNight` on day 365. | Reads notices and policy; writes ledger + notice. | Appeal policy text derived from `INSURANCE_APPEAL_POLICY`. | Debits `cash`, credits `other_income`. |
| `claim_non_crop_loss` | `insurance.ts#insuranceToolEntries` order 32.3, phase `M/A/E`. Aliases `incidentId`/`incident_id`, `eventId`/`event`. | `insurance.ts:1448-1678`. Resolves the decoded policy, forces the report day to today, resolves a state-derived loss from an incident/event (`resolveNonCropLoss`), derives the loss day from the incident opening or event start (`nonCropObservedLoss`), checks the 30-day notice, active status, coinsurance and the per-policy/incident/year settled key, then posts the payout **immediately**. | Premium side settles at Night; the claim itself has no Night caller. | `noncrop_claim_settled:<policy>:<reference>:<year>` and `noncrop_claims_<policy>` funds keys; ledger once implicit via the marker. No aggregate annual limit. | `NON_CROP_CLAIM_PAID` notice; result publishes coinsurance, carried/required and ignored args. | Debits `cash`, credits `other_income`. |
| `claim_disaster_aid` | `src/farmbench/tools/registry/disaster-aid.ts#disasterAidToolEntries` order 59.95, domain `programs`, phase `M/A/E`. | `disaster-aid.ts:91-331`. Requires a state-backed filing (`file_disaster_aid_documents`); acres and loss day come from the filing (caller values are echoed); evaluates event linkage, 30-day notice from the persisted loss/filing days, documents, acre cap (`farmAcreageForAid`), shared pool and recovery cap; posts a `receivables`/`gov_payments` pair and a 45-day `grant_payment` scheduled item; one claim per event/year. | `grantReceiptsNight` (`transfers-night.ts:260-326`) settles the scheduled item.
| `disaster_aid:<event>:<year>` application marker, pool key `<kind>_disaster`, `disaster_recovery:<event>:farm:<year>` funds; `assertProgramsState` bounds funds. | `get_disaster_aid_status` reports only events with filed documents, required documents, cap, loss day, claimed flag. | Receivable at filing; cash/`receivables` reversal at receipt. |
| `apply_grant` | `src/farmbench/tools/registry/programs.ts#programsToolEntries` order 24, domain `programs`, phase `M/A/E`. | `programs.ts:516-1403`. CRP redirects to `enroll_crp`; feed/grazing redirect to `claim_disaster_aid`; livestock/bee disaster evaluate through `evaluateExtendedProgram` (zero published rates → `RATES_PENDING`); cost-share checks preapproval, practice evidence, documents; ARC/PLC records the election and optionally the acreage report, enforcing the signup window and day-137 report cutoff. | `postFsaArcPlc` on day 215; `grantReceiptsNight` for grant payments. | `arc_plc:<election>:<crop>`, `acreage_report:`, `fsa_election_day:`, `fsa_acreage_day:`, `filed:acreage_report:`, EQIP preapproval/paid keys; funds pools and recovery key. | `get_programs` publishes eligibility, filed acreage, payment readout and deadlines. | Grant receivable posted to `receivables`/`gov_payments`; FSA payment posts directly on day 215. |

## Claim and aid facts (source-verified)

- Crop-loss notice: `rmaClaimTimeliness` returns late for `lossDay > 344` or
  `reportedDay - lossDay > 3`; `reportCropLossNotice` additionally requires the policy to
  cover the loss day. The loss day itself is not cross-checked against any recorded loss.
- Crop indemnity: `indemnityCentsFromPolicy` = `max(0, APH×coverage − actual) × price × insuredAcres`,
  where actual = harvested bushels / planted acres (harvest log + standing crop).
- Prevented planting: `preventedPlantingCentsForCrop(acres, guarantee, crop)` =
  `round(acres × APH × coverage × price × factor)` with factor 0.55 (corn) or 0.6 (soybean).
  Nothing ties `acres` to real farmland.
- Non-crop: incident loss = `playbook.lossPerDay × max(1, elapsedDays)` capped by the
  asset's book value and the sum insured, then coinsurance and deductible.

## Worked arithmetic (source-derived; not a runtime result)

Opening farm: 40 acres, corn at 80%, guarantee 75,768 cents/acre.

- Prevented planting on 40 acres pays `40 × 75,768 × 0.55 = 1,666,896` cents, against a
  gross premium of `1,285 × 40 = 51,400` cents (farmer-paid ~26,728 after F16-13's second
  subsidy).
- The same claim on 1,000 "insured" acres pays `41,672,400` cents for a $12,850 gross
  premium (F16-03).
- Ten 40-acre policies each paying a 64 bu/ac shortfall at 475 c/bu pay
  `10 × 64 × 475 × 40 = 12,160,000` cents (F16-04).
- Twelve contained barn-fire incidents at 10 elapsed days each pay
  `12 × 45,000 × 10 = 5,400,000` cents (capped per claim by asset value/sum insured) for
  `12 × 7,500 = 90,000` cents of response costs (F16-06).

## Evidence matrix

| Claim | Evidence | Class |
|---|---|---|
| Claim documents are state-derived, not caller attestations | `claimDocumentsFiledForCrop` (`insurance-engine.ts:1049-1065`); `report_crop_loss` refuses without them (`insurance.ts:601-617`) | source-verified |
| Prevented-planting acres are not capped by farm acreage | `insurance.ts:794-804`, `:864-888`; `insurance-engine.ts:416-426`; contrast `disaster-aid.ts#farmAcreageForAid` | source-verified |
| Prevented planting can be claimed then the crop planted | `settleDuePreventedPlanting` due-day equals filing day; `pp_*` keys read only by `insurance.ts`/`insurance-engine.ts`; planting paths never read them | source-verified |
| Multiple same-crop policies each settle | `insurance-night.ts:192-444` loop with no cross-policy key | source-verified |
| Non-crop claim ignores incident status/containment and has no annual aggregate | `non-crop-insurance.ts:626-694`; `insurance.ts:1547-1564` | source-verified |
| Disaster aid acres are capped by real farm acreage | `disaster-aid.ts#farmAcreageForAid`, `evaluateDisasterAid:468-481` | source-verified |
| Disaster prerequisites require an *active* policy | contradicted: `disaster-aid.ts:62-68` checks array length only | source-verified contradiction |
| Appeal is reachable in a one-year run | contradicted: denial writers only in `insuranceSettlementNight`; 60-day window from `lossDay` | source-verified contradiction |
| A prevented-planting claim is not treated as fraud at settlement | contradicted: `insurance-night.ts:218-239` (no planted acres) and `:241-308` (insured > planted) | source-verified contradiction |

## Findings

- **F16-05** (Critical): prevented planting pays and the acres can still be planted.
- **F16-06** (High): repeated contained incidents multiply non-crop payouts.
- **F16-08** (High): appeal cannot complete in a 365-day attempt.
- **F16-09** (Medium): caller-anchored loss day.
- **F16-10** (Medium): total loss and prevented planting settle as fraud/late instead of paying correctly.
- **F16-11** (Medium): disaster prerequisites accept any policy record.
- **F16-17** (Low): `apply_grant` disaster branch skips the shared recovery-cap check when no `eventId` is supplied (`programs.ts:613-629`).

## Stage verdict

**Partially functional.** The claim and aid tools are exposed, reachable and executed,
with state-derived documents, event linkage, dedupe keys and real settlement. But
prevented planting is both over-paying (unbounded, double-dippable) and mis-labelled as
fraud at year end, crop-loss timeliness is self-attested, the appeal recovery path is
unreachable, and the disaster prerequisite is weaker than advertised.

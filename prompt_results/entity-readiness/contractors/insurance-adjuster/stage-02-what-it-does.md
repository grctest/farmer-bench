# Stage 2 — What it actually does vs what it only records

**Gate verdict: Fully functional** (source-verified).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Filing releases an indemnity, not just a record | Pass | Night computes indemnity and posts it when the claim is ready (`finance/insurance-night.ts:268-366`). |
| Notice consumes persisted loss/policy state | Pass | `reportCropLossNotice` writes claim fields on the policy (`insurance-engine.ts:799-845`); documents are derived from state (`780-796`). |
| Adjuster hold resolves to payable outcome | Pass | `cropClaimReadiness` requires `day >= adjusterHoldUntilDay` (`864-894`); settlement checks it (`insurance-night.ts:310-339`). |
| Denial is authoritative and observable | Pass | `insuranceDenialNotice` / `INSURANCE_CLAIM_DENIED` (`insurance-engine.ts:605-645`); blocked notice (`insurance-night.ts:322-337`). |
| Premium paid with claim silently unprocessed | No | A blocked claim writes a denial notice and settles the policy year (`insurance-night.ts:316-338`). |
| Appeal pays | Pass | Overturned appeal posts cash/other-income (`tools/registry/insurance.ts:850-899`). |
| Non-crop claim pays | Pass | Posts payout and settled key (`insurance.ts:1306-1356`). |

## Trace

- **Tool / schema:** `report_crop_loss`, `claim_prevented_planting`,
  `appeal_insurance_denial`, non-crop tools.
- **Registration / availability:** `phase M/A/E`.
- **Handler:** inline closures.
- **Engine mutation:** policy claim fields, scheduled prevented-planting item,
  ledger.
- **Scheduler / Night:** `insuranceBillingNight`, `insuranceSettlementNight`
  (`insurance-night.ts:56,131`); prevented-planting item settled by
  `settleDuePreventedPlanting` (`insurance-engine.ts:447-550`) from the Night
  pass at `finance/lending-night.ts:126` (the old `insurance-night.ts:480-548`
  reference is stale: that file now ends at line 377).
- **Persisted state / invariants:** `claimYearIndex`, `claimLossDay`,
  `claimReportedDay`, `claimNoticeMet`, `adjusterHoldUntilDay`,
  `settledYear`, `settledCents`.
- **Observation / alert:** `get_insurance_status` hold flags (`observe.ts:1197-1207`).
- **Ledger / NAV:** `cash` / `other_income` on payout; `insurance` / `cash` on premium.
- **Source symbols:** `reportCropLossNotice`, `cropClaimReadiness`,
  `indemnityCentsFromPolicy`, `insuranceAppealDecision`.
- **Evidence class:** source-verified; runtime not re-probed.

## Notes

No path found where a premium is paid and a claim is silently dropped: every
unready claim is denied with a notice. Timing control is the defect (INS-1).

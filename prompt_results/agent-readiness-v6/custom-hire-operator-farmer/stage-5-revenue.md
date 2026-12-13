# Stage 5 - Revenue

Published rate x units, owner-hour conflicts, phase/season caps, direct costs, late/failed liability and one balanced posting. Evidence **source-verified**; runtime not re-probed.

## Evidence matrix

| Gate | Detail | Source symbol | Evidence | Verdict |
| --- | --- | --- | --- | --- |
| Rate authority | Rate and units come only from the published offer; the caller cannot pass a rate/unit/client that is not already published | `src/farmbench/engine/custom-job-market.ts#publishedCustomJobOffers`, `#acceptCustomJob` | source-verified | Pass |
| Gross | `customWorkRevenueCents(rateCents, units)` then the ancillary income helper with the phase cap | `custom-job-market.ts:405-410`; `src/farmbench/engine/ancillary-income.ts#phaseAncillaryCapCents`, `#cappedAncillaryIncomeCents` | source-verified | Pass |
| Season cap | Revenue is additionally bounded by the remaining season ancillary cap before posting | `custom-job-market.ts:411-415` | source-verified | Pass |
| Owner hours | Derived unconditionally and checked before settlement, so an omitted `hours` argument cannot remove the conflict check | `custom-job-market.ts#customJobOwnerHours` (`:209-215`), `:379-391` | source-verified | Pass |
| Liability | Late/failed liability is engine-derived and capped at revenue, so a late job cannot cost more than it pays; the balancing entry is `losses` debit / `cash` credit | `custom-job-market.ts:416-460`; `ancillary-income.ts#customWorkLateLiabilityCents` | source-verified | Pass |
| Net and posting | Net = max(0, revenue - liability); one balanced entry posts cash debit / `custom_work` credit for net and the liability leg when present | `custom-job-market.ts:424-460,498-503` | source-verified | Pass |
| Idempotency | `acceptedOfferIds` prevents a second settlement of the same offer | `custom-job-market.ts:346-353,522-525` | source-verired | Pass |
| Ancillary path | `record_ancillary_income` uses the capped helper and the ancillary dominance guard, so custom work cannot dominate the cap without the guard | `finance.ts:2633`; `ancillary-income.ts#ancillaryDominanceGuard`, `#customWorkMarginCents` | source-verified | Pass |
| Caller marks | No caller rate/unit/client mark is read to create revenue; `hours`, `completed` and `daysLate` only affect the hour check, standing and liability | `custom-job-market.ts:329-345` | source-verified | Pass |
| Rejections | Capacity, licence and unknown offer refusals leave state unchanged | `custom-job-market.ts:342-391` | source-verified | Pass |

## Notes

- Acceptance settles revenue without a production order by design; the field effect is a separate optional consequence (see stage 4). The audit does not treat revenue settlement as proof of field work.
- Loss-making/late jobs reconcile: liability is capped at revenue and both legs are posted.

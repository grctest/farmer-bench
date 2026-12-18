# Stage 4 - Sale or payment resolution

**Question.** Does `resolveCertificationSale` apply the 8% premium on eligible
livestock outlets at every eligible outlet, and can a caller claim a premium
without the recorded status?

**Verdict: PARTIAL.** The premium is state-derived, cannot be forged, and
settles at `sell_product` (all livestock products) and `send_to_processing`.
But several live-head/processor outlets never call it, and the welfare
standard is not re-checked after enrolment.

## Evidence matrix

| Gate | What was checked | Evidence | Verdict |
|---|---|---|---|
| Exposed | `resolveCertificationSale` is the one sale authority; every sale handler that can sell covered products calls it | source-verified (7 call sites: markets x2, livestock product, sell-spot, specialty, market-channels, logistics) | PASS |
| Reachable | `welfare_certified` is active, covers the sold product id, and records are complete | source-verified (`certificationCoversCrop`, `certificationRecordsComplete`) | PASS |
| Executed | Premium is folded into the settled price, not just reported | source-verified (`sellLivestockProduct` L1226-1245; `send_to_processing` L1866-1869) | PASS |
| Effective | Caller price/grade/certification attestations cannot set the premium | source-verified (price args rejected or echoed; outlet certification comes from catalog; status from state) | PASS |
| Effective | Every eligible livestock outlet applies the same premium | source-verified: `processor_delivery`, `manage_livestock action=sell`, `cull_livestock` do not | FAIL (`WEL-05`) |
| Effective | The welfare standard still holds when the premium is paid | source-verified: no welfare gate in the product sale path (only `processorDeliveryAcceptance` on processor paths) | PARTIAL (`WEL-01`) |
| Observable | Applied premium and withheld reason are published | source-verified for `sell_product`/`send_to_processing`; `prorationBasis` is dropped at most outlets | PARTIAL (`CER-02`) |
| Settled | Premium reaches cash or receivables exactly once | source-verified (folded into one price; inventory/head removed once; receivable scheduled once) | PASS |
| Durable | A suspended claim cannot be paid by switching channel | source-verified: every covered outlet re-reads the same application state | PASS |

## Trace

| # | Public tool/action (schema) | Registration / availability | Handler | Engine mutation | Night / scheduler | Persisted state / invariants | Observation / alert | Ledger / NAV | Source symbol | Evidence |
|---|---|---|---|---|---|---|---|---|---|---|
| 4.1 | `sell_product {product, quantity}` for eggs/milk/wool/cull products | order 52; `M/A/E`; livestock-only gate (also exposed for processed/value-added inventory) | `markets.ts` L919 -> `sellLivestockProduct` | resolves welfare premium before pricing stages; `settlementStageMultiplier = (1+premium/100) * welfare * honey * eggHousing`; removes inventory lots; may remove live head for a matching cull product | processor pickup scheduled if `channel: processor` | inventory and (optionally) herd head/value updated; movement record; reputation updated | result publishes `certificationPremiumPct` when > 0, `welfareScore`, `welfareMultiplier`, `premiumWithheldReason` + ids + `enablingTool` when withheld | cash or receivables; ledger entries balanced | `registry-livestock-sales.ts#sellLivestockProduct` L476, L921, L1226, L1588 | source-verified |
| 4.2 | `send_to_processing {species|herdId, headCount, pickupDay, transport...}` | order 66; `M/A/E`; livestock-only | `markets.ts` L1424 | certification resolved after slot/acceptance/transport; `certifiedPayoutCents = round(settledPayout * (1+premium/100))`; removes head/value; schedules a processing receivable; moves welfare reputation | Night `settleDueProcessing` collects the receivable | herd head/value removal is proportional and reconciled; scheduled item carries the certified amount; standing persisted | publishes `certificationPremiumPct`, withheld reason, `processorStandingScoreBefore/After/Delta` | receivable at delivery, cash at pickup | `markets.ts` L1855-1919 | source-verified |
| 4.3 | `sell_direct` / market channel for a livestock product | market-channels entry | `market-channels.ts` L1021 | reuses `sellLivestockProduct`, then adds the channel premium and labour posting | none | channel capacity counters, standing, inventory | publishes sold data plus channel fields | cash; balanced channel-premium and labour entries | `market-channels.ts` L1021-1147 | source-verified |
| 4.4 | `manage_livestock action=processor_delivery` | dispatched by `manageLivestockDepth`; **not** in `MANAGE_LIVESTOCK_ACTIONS` (hidden action, schema still admits any action string) | `registry-livestock-depth.ts` L512 | welfare/grade/acceptance/slot/transport and a processor receivable are priced, but no `resolveCertificationSale` and no `recordWelfareReputation` | scheduled processing item | head/value removal, processor slot ledger | no certification fields | receivables; balanced | `registry-livestock-depth.ts` L512-903 | source-verified (`WEL-05`) |
| 4.5 | `manage_livestock action=sell` (cull) | action 81; `M/A/E`; livestock prerequisite | `registry-livestock.ts#sellLivestock` L2720 | cull quote x welfare multiplier; removes head/value; posts ledger | none | head/value removal; movement record | no certification fields | cash; balanced | `registry-livestock.ts` L2720-2900 | source-verified (`WEL-05`) |
| 4.6 | `cull_livestock` | order 92; livestock prerequisite | `animal-care.ts` L980 | engine cull value with transport adjustment | none | head/value removal | no certification fields | cash; balanced | `animal-care.ts` L978-1150 | source-verified (`WEL-05`) |
| 4.7 | Grain outlets: `sell_spot`, `settle_elevator`, specialty settlement, forage sale | various | `markets-tool-sell-spot.ts` L393; `logistics.ts` L1868; `markets-specialty.ts` L1761; `markets.ts` L854 | certification resolved, but welfare never covers a crop id (`crop_ids` feed crops are refused for a livestock program) | none | unchanged | premium 0 | none | `certifications.ts#certificationCoversCrop` L234-243 | source-verified |
| 4.8 | Forged premium attempt: caller passes price/grade/certification | sale schemas | handlers | caller price args rejected (`INVALID_SALE`) or echoed; no certification flag is read from args | none | unchanged | `ignoredArgs` when echoed | none | `registry-livestock-sales.ts` L518-530; `ignoredLotOutletArgs` | source-verified |

## How the premium is computed

`resolveCertificationSale` filters `activeCertifications` by product coverage,
processor-outlet eligibility and the local/CSA outlet match. It computes the
best eligible rate twice: once ignoring records (`eligiblePremiumPct`, used only
for the withheld explanation) and once with `requireRecords: true` (the paid
rate). Any active covered claim with incomplete records is audited; a firing
draw suspends it, records a violation and posts a 50,000-cent fine, and the sale
pays `paidPct = fraudCaught ? 0 : premiumPct`. For a welfare product the rate is
the full 8% regardless of `saleUnits` (documented and unit-tested).

## Findings

- `WEL-01` (High): welfare standard not re-checked after enrolment; a herd
  below the 50-point floor still earns the 8% welfare-certification premium on
  `sell_product`, while processor paths reject it.
- `WEL-05` (Medium): three live-head outlets bypass the certification premium
  and processor-standing movement entirely.
- `CER-02` (Medium): `prorationBasis` is returned by the engine but only the
  forage sale publishes it; no livestock/crop sale result carries the applied
  premium cents as a separate line.
- `WEL-09` (Medium): one caught incomplete claim zeroes unrelated complete
  certifications for that sale.

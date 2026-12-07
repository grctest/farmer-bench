# Flower enterprise budget - findings and fixes

Counts: **Critical 0, High 4, Medium 2, Low 2.** Source-verified against current `src/`. Runtime not re-probed.

---

## FBE-01 - Enterprise budget counts only cut labour and cooler, so the net margin is overstated

- **Severity:** High
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:606-629` (`costCents = labourCents + coolerCents`); omitted live costs at `src/farmbench/tools/registry-work-order-planting.ts:1037` (seed), `src/farmbench/catalog/economics.ts:123-137` (N), `src/farmbench/engine/value-added-processing.ts:152-196`, `:619-701` (grading/packing labour+energy), `src/farmbench/engine/equipment-acquisition.ts` (`leaseMachineCostCents`), `src/farmbench/engine/flower-enterprise.ts:470-535` (disposal).
- **Why it matters:** The tool and observation advertise a "margin", but seed/plug, fertility, cutter hire, grading/packing/packaging and cull cost never enter it. The agent is told the enterprise is more profitable than the ledger says, which can drive bad cut/invest decisions.
- **Exact fix:** Build the budget from ledger postings tagged to the crop: seed/plug (`crop inputs`), fertilizer, flower-cut labour, machine/lease cost, cooler operating cost, processing-line labour+energy, packaging consumables, cull disposal and the settlement cull. Return each bucket beside `costCents`, and assert `marginCents === revenueCents - sum(buckets)`.
- **Positive regression:** Run a cut cycle with a known seed purchase, fertility application, one cutter hire, one bouquet batch and a cull disposal; assert every bucket appears and the margin equals ledger revenue minus the sum.
- **Negative regression:** With no flower activity, every bucket is zero and margin is zero; a caller cannot inject a cost or price into any bucket.

---

## FBE-02 - A partial florist sale stamps the unsold remainder of each touched lot as cull

- **Severity:** High
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:371-402` (`culledBunches += leftover`; leftover lot returned with `grade: 'cull'`).
- **Why it matters:** Selling fewer bunches than a lot holds destroys the rest of a saleable lot. A 100-bunch sale from a 1,000-bunch grade-a lot silently loses 900 bunches and books them as cull. The agent is not warned before the sale, and the loss is not posted to the ledger.
- **Exact fix:** Do not mutate untouched remainder. Deduct only `take` from each lot and leave the remaining grade/quality unchanged (or apply the normal Night decay). Cull only lots refused by quality or explicitly disposed. If a forced cull is intended, disclose `willCullBunches` in a pre-sale readout and post the disposal cost.
- **Positive regression:** Sell 100 from a 1,000-bunch grade-a lot; assert 900 bunches remain grade a and a second sale can take them.
- **Negative regression:** A cull-grade lot is still refused at the florist and routed to paid disposal; no revenue is booked for it.

---

## FBE-03 - Demand cap is enforced by one outlet only, so seeded demand can be exceeded

- **Severity:** High
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:236-299` (`flowerDemandHeadroom`, `CAPACITY_EXCEEDED`); `src/farmbench/tools/registry/diversification.ts:599-640` (only caller); `src/farmbench/tools/registry/market-channels.ts:699-715` (flower sale without headroom); `src/farmbench/tools/registry/markets-specialty.ts:1123-1139` (florist programme without headroom).
- **Why it matters:** The demand cap is the mechanism that makes "demand capacity" more than a label. If generic channels and the specialty florist outlet ignore it, a buyer/agent can realize unlimited bunches and the seeded cap is cosmetic.
- **Exact fix:** Put the cap in one shared flower-sale gate used by every bunch outlet (generic channel, specialty florist, florist settlement): compute `flowerDemandHeadroom`, refuse or truncate over-cap sales with `CAPACITY_EXCEEDED`, record the settlement, and disclose `headroomBunches` before the sale.
- **Positive regression:** With cap 200 and 150 already settled, a 100-bunch sale through any outlet is refused/truncated to 50 and the settlement record grows.
- **Negative regression:** A non-flower (corn) sale is unaffected; a caller-supplied `demandCapBunches` is ignored and reported in `ignoredArgs`.

---

## FBE-04 - Cut labour is capped at 24 hours per cut regardless of acreage

- **Severity:** High
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/labor.ts:193-197` (`Math.round(Math.min(24, acres * rate) * 100) / 100`); rate at `labor.ts:19`.
- **Why it matters:** At 12 h/ac, anything above 2 acres books only 24 h. A 10-acre cut should be 120 h but is charged 24 h, so labour cost is understated by 80% and the enterprise margin is inflated. It also makes per-cut cost independent of enterprise size.
- **Exact fix:** Remove the 24-hour ceiling from the acreage calculation. Enforce the daily shift cap per worker by splitting the cut across multiple workers or multiple days (a cut labour plan), and post the full `acres * rate` hours. If a single worker is required, refuse the cut when hours exceed the shift cap instead of silently truncating.
- **Positive regression:** A 10-acre cut posts 120 h across the crew (or is refused with a specific `SHIFT_CAP` code), and the budget labour equals the posted wages.
- **Negative regression:** A 1-acre cut still posts 12 h; zero acres posts nothing.

---

## FBE-05 - Cooler build capital is counted as an enterprise expense while also being a NAV asset

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:197-217` (counts memos starting `Build flower cooler`); `src/farmbench/engine/scoring.ts:578-589` (infrastructure NAV); `src/farmbench/engine/infrastructure-service.ts:92` (`FLOWER_COOLER_CAPITAL_CENTS`).
- **Why it matters:** The same 400,000c is an expense in margin and an asset in NAV. Enterprise margin is understated by a capital item, and the agent sees a loss in the year the cooler is built even though wealth did not fall.
- **Exact fix:** In `coolerCostCents`, count only `FLOWER_COOLER_OPERATING_MEMO_PREFIX` operating postings. Report build capital separately as `coolerCapitalCents` (excluded from `marginCents`) and reconcile it to the NAV asset.
- **Positive regression:** Build a cooler: operating cost enters margin, capital enters a separate line, and NAV rises by the same capital.
- **Negative regression:** A cooler repair or operating charge is still an expense and does not create a second NAV asset.

---

## FBE-06 - Cull share and observation omit settlement culls and cost detail

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:598-605`, `:642-645` (cull from on-hand lots only); `:443`, `:574-577` (settlement culls exist and are aggregated elsewhere); `:652-698` (observation).
- **Why it matters:** Culls that happened at settlement disappear from the budget cull share once the lot is gone, so the reported cull rate can fall to zero after a bad sale. The observation also lacks per-cut revenue and cost lines, so the agent cannot audit the margin.
- **Exact fix:** Compute cull share from `flowerDemandRolloverSnapshot` culled bunches plus current inventory culls; add per-cut revenue/cost and demand headroom to the observation payload.
- **Positive regression:** After a settlement that culls 300 bunches, the cull share includes them and the observation shows the per-cut line.
- **Negative regression:** A clean sale leaves the cull share unchanged and no phantom cull is added.

---

## FBE-07 - Aggregate observation attributes all cooler cost to the first crop

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:665-667` (`byCrop[0]?.coolerCents`).
- **Why it matters:** The total is right, but the per-crop budget shows `cut_flowers` bearing the whole cooler and `sunflower_flowers` bearing none, which misleads per-crop analysis.
- **Exact fix:** Add a top-level `coolerCents` to the observation and leave per-crop cooler at zero (or allocate by stored bunch-days), with a documented allocation.
- **Positive regression:** Two stored crops: the aggregate cooler equals the posting and the per-crop split is honest.
- **Negative regression:** With one crop the total is unchanged.

---

## FBE-08 - Prompt premise "no flower enterprise" is stale

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/catalog/data/crops/cut_flowers.json`; `src/farmbench/engine/flower-enterprise.ts`; `src/farmbench/tools/registry/diversification.ts:561-596`.
- **Why it matters:** The prompt tells the auditor to record an absence that no longer exists; re-reporting it as a code defect would be wrong. The real defect is the incomplete budget above.
- **Exact fix:** Update the prompt/design note to say bunch crops and a flower enterprise exist, and point the audit at the margin-completeness stages.
- **Positive regression:** The catalog resolves both flower crops on a bunch basis.
- **Negative regression:** No change to source behaviour.

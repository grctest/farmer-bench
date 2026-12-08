# Flower enterprise budget - findings and fixes

Counts (enhanced): **Critical 0, High 5, Medium 4, Low 1.** Original counts: Critical 0, High 4, Medium 2, Low 2. Source-verified against current `src/`. Runtime not re-probed.

---

## FBE-01 - Enterprise budget counts only cut labour and cooler, so the net margin is overstated

- **Severity:** High
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:606-629` (`costCents = labourCents + coolerCents`); omitted live costs at `src/farmbench/tools/registry-work-order-planting.ts:1037` (seed), `src/farmbench/catalog/economics.ts:123-137` (N), `src/farmbench/engine/value-added-processing.ts:152-196`, `:619-701` (grading/packing labour+energy), `src/farmbench/engine/equipment-acquisition.ts` (`leaseMachineCostCents`), `src/farmbench/engine/flower-enterprise.ts:470-535` (disposal).
- **Why it matters:** The tool and observation advertise a "margin", but seed/plug, fertility, cutter hire, grading/packing/packaging and cull cost never enter it. The agent is told the enterprise is more profitable than the ledger says, which can drive bad cut/invest decisions.
- **Exact fix:** Build the budget from ledger postings tagged to the crop: seed/plug (`crop inputs`), fertilizer, flower-cut labour, machine/lease cost, cooler operating cost, processing-line labour+energy, packaging consumables, cull disposal and the settlement cull. Return each bucket beside `costCents`, and assert `marginCents === revenueCents - sum(buckets)`.
- **Positive regression:** Run a cut cycle with a known seed purchase, fertility application, one cutter hire, one bouquet batch and a cull disposal; assert every bucket appears and the margin equals ledger revenue minus the sum.
- **Negative regression:** With no flower activity, every bucket is zero and margin is zero; a caller cannot inject a cost or price into any bucket.

Re-verified: `engine/flower-enterprise.ts:629` (source-verified) - `costCents = labourCents + coolerCents` unchanged; seed, fertility, hire, grading/packing and disposal are still absent from the margin.

---

## FBE-02 - A partial florist sale stamps the unsold remainder of each touched lot as cull

- **Severity:** High
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:371-402` (`culledBunches += leftover`; leftover lot returned with `grade: 'cull'`).
- **Why it matters:** Selling fewer bunches than a lot holds destroys the rest of a saleable lot. A 100-bunch sale from a 1,000-bunch grade-a lot silently loses 900 bunches and books them as cull. The agent is not warned before the sale, and the loss is not posted to the ledger.
- **Exact fix:** Do not mutate untouched remainder. Deduct only `take` from each lot and leave the remaining grade/quality unchanged (or apply the normal Night decay). Cull only lots refused by quality or explicitly disposed. If a forced cull is intended, disclose `willCullBunches` in a pre-sale readout and post the disposal cost.
- **Positive regression:** Sell 100 from a 1,000-bunch grade-a lot; assert 900 bunches remain grade a and a second sale can take them.
- **Negative regression:** A cull-grade lot is still refused at the florist and routed to paid disposal; no revenue is booked for it.

Re-verified: `engine/flower-enterprise.ts:373-403` (source-verified) - the leftover of every taken lot is returned with `grade: 'cull'` and a cull `flowerQuality` block; the settlement record books `culledBunches` (`:443`) but no ledger loss.

---

## FBE-03 - Demand cap is enforced by one outlet only, so seeded demand can be exceeded

- **Severity:** High
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:236-299` (`flowerDemandHeadroom`, `CAPACITY_EXCEEDED`); `src/farmbench/tools/registry/diversification.ts:599-640` (only caller); `src/farmbench/tools/registry/market-channels.ts:699-715` (flower sale without headroom); `src/farmbench/tools/registry/markets-specialty.ts:1123-1139` (florist programme without headroom).
- **Why it matters:** The demand cap is the mechanism that makes "demand capacity" more than a label. If generic channels and the specialty florist outlet ignore it, a buyer/agent can realize unlimited bunches and the seeded cap is cosmetic.
- **Exact fix:** Put the cap in one shared flower-sale gate used by every bunch outlet (generic channel, specialty florist, florist settlement): compute `flowerDemandHeadroom`, refuse or truncate over-cap sales with `CAPACITY_EXCEEDED`, record the settlement, and disclose `headroomBunches` before the sale.
- **Positive regression:** With cap 200 and 150 already settled, a 100-bunch sale through any outlet is refused/truncated to 50 and the settlement record grows.
- **Negative regression:** A non-flower (corn) sale is unaffected; a caller-supplied `demandCapBunches` is ignored and reported in `ignoredArgs`.

Re-verified: `engine/flower-enterprise.ts:236-299`, `tools/registry/market-channels.ts:699-738`, `tools/registry/markets-specialty.ts:1083-1145` (source-verified) - `flowerDemandHeadroom` is still called only from `settleFloristDemand`, the budget and the rollover snapshot; neither alternative flower outlet consults it.

---

## FBE-04 - Cut labour is capped at 24 hours per cut regardless of acreage

- **Severity:** High
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/labor.ts:193-197` (`Math.round(Math.min(24, acres * rate) * 100) / 100`); rate at `labor.ts:19`.
- **Why it matters:** At 12 h/ac, anything above 2 acres books only 24 h. A 10-acre cut should be 120 h but is charged 24 h, so labour cost is understated by 80% and the enterprise margin is inflated. It also makes per-cut cost independent of enterprise size.
- **Exact fix:** Remove the 24-hour ceiling from the acreage calculation. Enforce the daily shift cap per worker by splitting the cut across multiple workers or multiple days (a cut labour plan), and post the full `acres * rate` hours. If a single worker is required, refuse the cut when hours exceed the shift cap instead of silently truncating.
- **Positive regression:** A 10-acre cut posts 120 h across the crew (or is refused with a specific `SHIFT_CAP` code), and the budget labour equals the posted wages.
- **Negative regression:** A 1-acre cut still posts 12 h; zero acres posts nothing.

Re-verified: `engine/labor.ts:19-22`, `:26-39`, `:193-197` (source-verified) - `flowerCutHoursForAcres` and `flowerCutBookedHours` both still clamp at 24 hours; the shift-cap check at `:262-271` runs after the clamp, so it can never see the true acreage hours.

---

## FBE-05 - Cooler build capital is counted as an enterprise expense while also being a NAV asset

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:197-217` (counts memos starting `Build flower cooler`); `src/farmbench/engine/scoring.ts:578-589` (infrastructure NAV); `src/farmbench/engine/infrastructure-service.ts:92` (`FLOWER_COOLER_CAPITAL_CENTS`).
- **Why it matters:** The same 400,000c is an expense in margin and an asset in NAV. Enterprise margin is understated by a capital item, and the agent sees a loss in the year the cooler is built even though wealth did not fall.
- **Exact fix:** In `coolerCostCents`, count only `FLOWER_COOLER_OPERATING_MEMO_PREFIX` operating postings. Report build capital separately as `coolerCapitalCents` (excluded from `marginCents`) and reconcile it to the NAV asset.
- **Positive regression:** Build a cooler: operating cost enters margin, capital enters a separate line, and NAV rises by the same capital.
- **Negative regression:** A cooler repair or operating charge is still an expense and does not create a second NAV asset.

Re-verified: `engine/flower-enterprise.ts:197-217`, `engine/scoring.ts:578-590` (source-verified) - `coolerCostCents` still matches `Build flower cooler` memos and `infrastructureAssetNavCents` is still added to `structures` NAV. Note the same helper also has no year filter - see NEW-01.

---

## FBE-06 - Cull share and observation omit settlement culls and cost detail

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:598-605`, `:642-645` (cull from on-hand lots only); `:443`, `:574-577` (settlement culls exist and are aggregated elsewhere); `:652-698` (observation).
- **Why it matters:** Culls that happened at settlement disappear from the budget cull share once the lot is gone, so the reported cull rate can fall to zero after a bad sale. The observation also lacks per-cut revenue and cost lines, so the agent cannot audit the margin.
- **Exact fix:** Compute cull share from `flowerDemandRolloverSnapshot` culled bunches plus current inventory culls; add per-cut revenue/cost and demand headroom to the observation payload.
- **Positive regression:** After a settlement that culls 300 bunches, the cull share includes them and the observation shows the per-cut line.
- **Negative regression:** A clean sale leaves the cull share unchanged and no phantom cull is added.

Re-verified: `engine/flower-enterprise.ts:598-605`, `:652-698` (source-verified) - `cullBunches` still reads on-hand lots only; the rollover snapshot aggregates settlement culls at `:574-577` but the observation does not consume it.

---

## FBE-07 (Low -> Medium) - Aggregate observation attributes all cooler cost to the first crop

- **Severity:** Low -> Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:627`, `:665-667` (`byCrop[0]?.coolerCents`).
- **Why it matters:** The total is right, but the per-crop budget shows `cut_flowers` bearing the whole cooler and `sunflower_flowers` bearing none, which misleads per-crop analysis.
- **Exact fix:** Add a top-level `coolerCents` to the observation and leave per-crop cooler at zero (or allocate by stored bunch-days), with a documented allocation.
- **Positive regression:** Two stored crops: the aggregate cooler equals the posting and the per-crop split is honest.
- **Negative regression:** With one crop the total is unchanged.

Re-verified and corrected: `engine/flower-enterprise.ts:627`, `:665-667` (source-verified) - the original description understates the defect. `flowerEnterpriseBudget` assigns the **full** state-wide cooler cost to **every** crop (`coolerCents = coolerCostCents(state)`), so both per-crop margins are understated by the whole cooler, and the aggregate observation then takes `byCrop[0]`'s copy. Per-crop margins do not sum to the aggregate margin. Re-graded Low -> Medium because `get_flower_enterprise_budget?cropId=...` returns that per-crop number as its primary output and an agent comparing crops is materially misled. The fix (top-level cooler, zero/allocated per crop) remains valid and also resolves the double count.

---

## FBE-08 - Prompt premise "no flower enterprise" is stale

- **Severity:** Low
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/catalog/data/crops/cut_flowers.json`; `src/farmbench/engine/flower-enterprise.ts`; `src/farmbench/tools/registry/diversification.ts:561-596`.
- **Why it matters:** The prompt tells the auditor to record an absence that no longer exists; re-reporting it as a code defect would be wrong. The real defect is the incomplete budget above.
- **Exact fix:** Update the prompt/design note to say bunch crops and a flower enterprise exist, and point the audit at the margin-completeness stages.
- **Positive regression:** The catalog resolves both flower crops on a bunch basis.
- **Negative regression:** No change to source behaviour.

Re-verified: `prompts/plan-prompt/finance-08-flower-enterprise-budget.md:3`, `:45` (source-verified against the prompt file) - the stale "no flower enterprise" premise is still in the prompt; the code findings below are the real defects.

---

## New findings (enhancement pass)

## NEW-01 - Budget mixes lifetime revenue/cooler with year-scoped labour

- **Severity:** Medium
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:180-195` (`cropRevenueCents` - no year filter), `:197-217` (`coolerCostCents` - no year filter), `:606-620` (labour filtered by `posting.yearIndex === yearIndex`), `:628-629`.
- **Why it matters:** For any year after the first, `revenueCents` is cumulative over the whole run while `labourCents` is annual, and `coolerCents` includes every prior year's build capital and operating cost. The reported `marginCents` is therefore neither a lifetime nor an annual figure, and year-over-year comparisons are meaningless. The tool accepts an explicit `yearIndex` (`tools/registry/diversification.ts:572-576`), which advertises a per-year budget the computation does not deliver.
- **Exact fix:** Scope every reader to the requested year: filter postings by their clock day/year (the posting carries `day`/`phase`/`tick`; derive `yearIndex` from the run calendar or store it on the memo/posting), or persist per-year flower revenue and cooler cost counters. Assert `marginCents === revenueCents - costCents` per year and that year N+1 starts at zero.
- **Positive regression:** Run two seasons with sales in each; the year-2 budget counts only year-2 revenue and cooler cost, and equals the sum of its buckets.
- **Negative regression:** A single-season run is unchanged; a settlement from a prior year never leaks into the current budget.

---

## NEW-02 - Florist settlement bypasses the collateral-lien sale guard

- **Severity:** High
- **Evidence class:** source-verified
- **Symbols:** `src/farmbench/engine/flower-enterprise.ts:259-461` (`settleFloristDemand` - no `lienSaleGuard`); `src/farmbench/tools/registry/diversification.ts:598-641` (`settle_florist_demand` handler - no guard). Compare `src/farmbench/tools/registry/market-channels.ts:742-749`, `markets-specialty.ts:951`, `markets.ts:695`, `:929`.
- **Why it matters:** Every other sale outlet refuses a pledged lot with `SALE_REQUIRES_LIEN_RELEASE`, but the florist settlement sells flower lots straight out of inventory. A lot pledged as loan collateral can be converted to cash through `settle_florist_demand`, defeating the lien (the synthesis notes `LIEN_LOCK_MODE = memo_only`, but even the memo is skipped here).
- **Exact fix:** In `settleFloristDemand`, before consuming each lot, call `lienSaleGuard(state.programsState?.applications ?? [], lot.id)` and skip/refuse pledged lots with `SALE_REQUIRES_LIEN_RELEASE` and `enablingTool: 'request_lien_release'` (match the other outlets' code and data shape). The handler should surface the refusal.
- **Positive regression:** Pledge a flower lot, then call `settle_florist_demand` → refused with `SALE_REQUIRES_LIEN_RELEASE`, no posting, lot intact; after release, the same call succeeds.
- **Negative regression:** Unpledged lots settle exactly as today, including the partial-sale cull behaviour; a grain lot is unaffected.

---

## Enhancement pass summary

| ID | Disposition |
|---|---|
| FBE-01 | Confirmed - High; `costCents = labourCents + coolerCents` at `flower-enterprise.ts:629` |
| FBE-02 | Confirmed - High; leftover lots still stamped `cull` at `flower-enterprise.ts:373-403` |
| FBE-03 | Confirmed - High; demand cap still enforced only by `settleFloristDemand` |
| FBE-04 | Confirmed - High; 24-hour clamp still at `labor.ts:37`, `:196` |
| FBE-05 | Confirmed - Medium; cooler capital still expensed in margin while in NAV |
| FBE-06 | Confirmed - Medium; cull share still on-hand only; no per-cut observation lines |
| FBE-07 | Corrected - Low -> Medium; every per-crop budget carries the full cooler, not just the first |
| FBE-08 | Confirmed - Low; prompt premise still stale |
| NEW-01 | New - Medium; lifetime revenue/cooler vs year-scoped labour in the same margin |
| NEW-02 | New - High; florist settlement has no lien guard |

Counts: 7 confirmed, 1 corrected, 0 invalidated, 2 new.

# Findings and fixes — milk-components-SCC farmer

Severity-ranked findings from a source-verified audit of the component/SCC/cold-chain milk-sale loop. Every section-4 symbol and every helper named by the design docs was opened in source and its callers traced across `src/` and `tests/`; dispatcher routes, the collect/sale gates, ledger settlement and the livestock/market tick systems were followed. One fixed-seed probe was attempted and **succeeded** (no EIO on this run) but was a `noop_loop`, so component-to-cash claims rest on source plus committed artifacts. No live model provider was used. Cross-references point to the stage documents in this folder.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | **High** | Sale-time `milkSpoilageShare` haircut is unreachable: a warm tank is blocked upstream, so no graded spoilage ever reaches cash. | 5, 8 |
| F-02 | **High** | Caller-supplied `tankTempC` bypasses both the cold-chain sale block and the spoilage calculation. | 5, 6, 7 |
| F-03 | Medium-High | No pre-sale grade/component/SCC/cold-chain projection in `buildObservation`; warm-only dairy alert is dead. | 1, 4 |
| F-04 | Medium-High | Documented SCC discount helper (`milkSccDiscountFactor`) and `lactationCurveFraction` are dead code with conflicting tier tables. | 2, 3 |
| F-05 | Medium | `milkGrade` is label-only: no independent premium, discount or acceptance effect; cash uses the same component multiplier. | 4 |
| F-06 | Medium | SCC rejection tier unreachable behind the `>400` block; premium is automatic after nightly decay to 80. | 3, 7 |
| F-07 | Medium | Buyer standing (`processor` reputation) is written but never consulted by the milk quote; milk creates no receivable. | 6, 8 |
| F-08 | Medium | No committed 365-day driver/artifact exercises a milk sale; validity docs contradict the committed baseline numbers. | 8 |
| F-09 | Info (works) | Fixed-seed `--seed 1` dispatcher probe succeeded: 1460 ticks, noop_loop, explicit hash/NAV; no EIO observed in this run. | all |
| F-10 | Info (works) | Verified-working mechanics: caller-price rejection, engine-derived component/SCC quote to cash/NAV, live milking blocks, real cold-chain volume loss, balanced ledger. | 2, 3, 6, 7 |

---

## F-01 — High — sale-time spoilage haircut is unreachable

- **Evidence:** `sellLivestockProduct` calls `milkAndBlock` first with `tankTempC` (`src/farmbench/tools/livestock/registry-livestock-sales.ts:399-415`). `milkAndBlock` blocks when `!tankCoolingOk(tankTempC)` (`src/farmbench/engine/dairy-operations.ts:363-370`), and `tankCoolingOk` is `tankTempC <= 4` (`:75-81`, `TANK_TEMP_SAFE_MAX_C = 4` at `:86`), returning `COOLER_FAILURE` at `registry-livestock-sales.ts:416-435`. Later, `milkSpoilageShare` is applied at `:598-603` but returns 0 whenever `tankTempC <= 4` (`dairy-operations.ts:277`). Both gates read the same value — caller override first, otherwise the averaged persisted `herd.tankTempC` (`registry-livestock-sales.ts:409-412` vs `:572-581`). [[lat.md/enterprise-economics#Chains and sale paths]]
- **Effect:** a cold-chain break can only block the sale or reduce production volume; the graded "spoiled milk sells for less" mechanic never changes `revenueCents`. `milkSpoilageShare` has live callers but no reachable positive value in the shipped path.
- **Fix:** make one cold-chain decision authoritative: keep the collection dump, remove the warm-tank sale block, and apply `milkSpoilageShare(persistedTankTemp, uncollectedHours)` to revenue with `milkSpoilageShare > 0` emitted in sale data. If the block is intended instead, delete the dead haircut and rename the mechanic. Add a seeded test forcing a warm persisted tank and asserting a strictly lower `revenueCents`.

## F-02 — High — caller-supplied tank temperature defeats quality gating

- **Evidence:** the sale block (`registry-livestock-sales.ts:409-412`), sale spoilage (`:572-581`) and collection gate (`src/farmbench/tools/livestock/registry-livestock.ts:702-705`) all accept `input['tankTempC']`. The dispatch validator permits the key: `src/farmbench/tools/registry.ts:294-303` builds its closed set from `ALL_TOOL_ARG_KEYS`, which contains `tankTempC` at `src/farmbench/tools/input-schema-fallbacks.ts:218`. Price keys are rejected (`registry-livestock-sales.ts:100-110,156-168`), but quality-condition keys are trusted without comparison to `herd.tankTempC`; milk lots also carry no SCC/grade/spoilage provenance (`:828-836`).
- **Effect:** an agent can pass `tankTempC: 3` while the persisted tank is warm, sell at full catalog-and-component price, and leave a warm-tank event with no cash consequence — defeating the persona's cold-chain edge and the price-integrity guarantee.
- **Fix:** ignore the caller override in the gate and haircut (use persisted `herd.tankTempC`), or accept only overrides `>=` the stored value and return a dedicated rejection otherwise; stamp condition provenance on the milk lot. Add a regression test that a low override cannot sell warm milk at full price.

## F-03 — Medium-High — no pre-sale grade/component/SCC/cold-chain projection

- **Evidence:** `buildObservation` (`src/farmbench/engine/observe.ts:667`) herd view at `:708-747` exposes `productUnits`, `lactationDay`, `breeding`, feed/water and weights but no `scc`, `milkFatPct`, `milkProteinPct`, `tankTempC`, grade or multiplier. Those live in `get_herd_status` (`src/farmbench/tools/registry/foundation.ts:314-321`) and `milk_test` (`src/farmbench/tools/registry/observability.ts:915-918,994-996`); multipliers/grade appear only in action results (`registry-livestock.ts:850-864`; `registry-livestock-sales.ts:714-724`). The dairy alert calls `tankDumpNotice` with `dumpShare: 0` (`observe.ts:2002-2010`), so its warm-only branch is null (`dairy-operations.ts:257-259`). [[lat.md/tools#Observations]]
- **Effect:** an agent cannot compute or plan the payable milk check before committing; a residual warm tank after the 2-tick cooler event emits no alert.
- **Fix:** add projected components, SCC tier, grade and net multiplier to the observation herd view; pass the real graded `dumpShare` into the alert; add a read-only `get_milk_quote` with an `enablingTool` hint.

## F-04 — Medium-High — documented SCC/lactation helpers are dead or contradictory

- **Evidence:** `milkSccDiscountFactor` (`dairy-operations.ts:440-447`, 200/400/1000 tiers) is called only by `sccDiscountFactor` (`src/farmbench/engine/livestock-depth.ts:316-319`), which is only re-exported (`src/farmbench/engine/livestock.ts:637`) with no production caller. `lactationCurveFraction` (`dairy-operations.ts:42-50`) has zero callers in `src/` or `tests/`; yield uses `woodLactationYieldLbPerDay` via `dailyMilkKg` (`:53-65`, `src/farmbench/engine/livestock-tick.ts:880-889`). [[lat.md/livestock#Livestock and apiary#Dairy and processing]] cites both as live, and `get_herd_status` advertises 200k/400k tiers (`foundation.ts:75`) versus calibrated 100k/350-500k/750k (`src/farmbench/engine/calibrated-livestock.ts:130-135`).
- **Effect:** an agent following the docs prices milk with the wrong bands; two SCC tier systems coexist and published helpers are no-ops.
- **Fix:** delete or route the dead helpers through `CALIBRATED_DAIRY`, correct [[lat.md/livestock#Dairy and processing]] and the tool description, and add an orphan/unused-export assertion.

## F-05 — Medium — milk grade is a label, not a price or acceptance lever

- **Evidence:** `milkGrade` (`dairy-operations.ts:288-328`) returns a `multiplier` that is the same `netMultiplier` from `milkComponentPricing`; the sale calls it but takes only `.grade` (`registry-livestock-sales.ts:544-549`) and applies `milkPricing.netMultiplier` separately (`:560-564`). The function comment says "pure labeling over the priced multiplier — no second discount" (`dairy-operations.ts:299-304`). No grade gate exists like the SCC/temperature blocks (`registry-livestock-sales.ts:399-436`), unlike crop grade pricing (`src/farmbench/engine/market-sale-paths.ts:61-69,109-135,217`).
- **Effect:** a "premium" grade pays nothing extra and a "utility" grade is not rejected; grade cannot be used as an agent lever and only appears post-action.
- **Fix:** either apply one authoritative grade-derived multiplier to cash and publish its cents impact, or remove grade from the sales persona surface and document it as descriptive only.

## F-06 — Medium — SCC rejection band is pre-empted; premium is automatic

- **Evidence:** `milkSettlementMultiplier` converts herd SCC ×1000 and can return `rejected: true` at ≥750 000 cells (`dairy-operations.ts:513-516,527`; `calibrated-livestock.ts:201-205,135`), but both live gates use `sccLimit: 400` and block first (`registry-livestock.ts:717`; `registry-livestock-sales.ts:413`). Nightly SCC decays toward a floor of 80 (`src/farmbench/engine/livestock-tick.ts:457-459`), which is inside the ≤100k premium band.
- **Effect:** the `rejected` branch is dead in live play; the agent's SCC work mostly preserves an automatic premium, and the penalty band is only reachable in the narrow 350-400k window.
- **Fix:** align the block threshold with the calibrated rejection band (or emit the calibrated reject code), and add a counterfactual asserting cash changes with SCC tier.

## F-07 — Medium — buyer standing is cosmetic for milk; no receivables path

- **Evidence:** each sale calls `recordSaleReputation(state, 'processor', revenueCents)` (`registry-livestock-sales.ts:673-685`; `src/farmbench/engine/reputation.ts:153-161`) and residue failures lower `counterpartyStanding.livestock_buyer` (`:282-348`), but `baseRevenueCents` uses only catalog price, certification, welfare and quality factors (`:551-557`) — never `reputationPriceMultiplier`, which is consumed elsewhere (`market-sale-paths.ts:123-130`; `src/farmbench/engine/market-system.ts:815-831`; `src/farmbench/engine/marketing-contracts.ts:687-690`). The sale debits cash immediately (`:643-645`) and does not create a receivable (`settleDueCollections`, [[lat.md/marketing-channels#Forward contracts and collections]]).
- **Effect:** improving buyer standing does not improve future milk prices, and "settlement into receivables" does not exist for this product.
- **Fix:** thread the `processor` reputation score into the milk quote or remove the cosmetic write; document cash-at-sale or route milk through collections.

## F-08 — Medium — no seeded milk-sale evidence; baseline docs drift from artifact

- **Evidence:** `src/farmbench/runner/scripted.ts:418-426` collects only eggs and `:618-629` sells only eggs; `dairy_day_loop` calls only `manage_livestock action=inspect` (`src/farmbench/runner/lifecycle-drivers.ts:795-802`) for a 7-day `scenario-dairy` scenario (`src/farmbench/runner/scenario-library.ts:105-110`). `docs/reference/scripted-year-baseline.json:14-44` records seeds 1/2/3 as `profitable: true` (+435,967 / +1,521,078 / +1,860,325 cents), while `lat.md/validity-evidence#Baselines` says all three are unprofitable and `lat.md/agent-readiness` cites ~$50k losses.
- **Effect:** no committed artifact demonstrates component/SCC value reaching cash over a 365-day season, and profitability claims are unreliable.
- **Fix:** add and publish a 365-day dairy-component driver with seed 1 (collect + `sell_product product=milk`, publishing revenue/multiplier/spoilage/grade/cash/NAV/reputation), reconcile the docs with the JSON, and enforce a documented floor.

## F-09 — Info (works) — fixed-seed dispatcher probe succeeded; EIO not observed here

- **Evidence:** one probe, `/workspace/.tools/bun src/farmbench/cli.ts run --seed 1` (workdir `/workspace/farmer-bench`), exited 0 and printed `run started`/`run completed` for `tool: noop_loop`, `steps: 1460`, `finalHash: 21cf24d5c9e9879c2f532dc00492668aee4966954d0a8b2311aa64dcece62015`, `navCents: 20052656`. The brief's expected `EIO reading .../src/farmbench/core/rng.ts` and 9p `Input/output error` did not occur on this single attempt; no live provider was invoked. [[lat.md/simulation#Phase clock]]
- **Effect:** runtime and the dispatcher are available here, so "probe unavailable" is not a valid excuse; however the probe exercised no dairy tool, so it is not component-to-cash evidence. Filesystem flakiness may still affect other runs and reads were retried where needed.
- **Fix:** none for the probe itself; add the dairy-sale driver of F-08 and rerun the intended `--seed 1` probe against it.

## F-10 — Info (works) — verified component/SCC-to-cash mechanics

- **Evidence:** live caller chains confirmed for `milkComponentPricing` (`dairy-operations.ts:558-583` → `registry-livestock-sales.ts:538-564`), `milkSettlementMultiplier` calling `sccPriceAdjustmentCentsPerCwt` (`dairy-operations.ts:487-530,513`; `calibrated-livestock.ts:191-225`), `milkSettlementValueCents` (`:547-555` → `registry-livestock-sales.ts:561-564`), caller-price rejection (`registry-livestock-sales.ts:100-110,156-168`), `milkAndBlock` at collect and sale (`registry-livestock.ts:696-758`; `registry-livestock-sales.ts:399-436`), `dairyTankTick`/`tankDumpNotice` in the tick (`src/farmbench/engine/livestock-tick.ts:803-818,968-986`), cold-chain volume loss (`:874-905,1059`), and balanced ledger cash → NAV (`registry-livestock-sales.ts:643-685`; `src/farmbench/engine/scoring.ts:372,477`). [[lat.md/livestock#Dairy and processing]] [[lat.md/validity#Publication gates]]
- **Effect:** butterfat, protein and reachable SCC tiers genuinely change the payable amount and cash; the suspected "SCC adjustment never reaches settlement" and "spoilage is notice-only" claims are only partly true (spoilage is unreachable for a different reason, F-01).
- **Fix:** none; preserve these paths when fixing F-01/F-02 and add regression tests so the wiring stays intact.

## Recommended fix order

1. **F-01, F-02** — make one cold-chain decision authoritative and bind quality overrides to persisted state; without this the persona's central spoilage edge cannot be trusted.
2. **F-03** — expose projected components, SCC tier, grade and spoilage before the sale so an agent can act on the (now real) mechanics.
3. **F-08** — add the 365-day seeded dairy-sale driver/artifact and reconcile the validity docs, so the repaired loop can be proven end-to-end.
4. **F-04, F-06** — collapse the duplicate SCC tier systems, remove dead helpers, and align the rejection band with the block.
5. **F-05, F-07** — decide the grade contract (label vs priced factor) and make buyer standing either affect the milk quote or stop being advertised as a lever.
6. **F-09, F-10** — keep the successful noop probe as a dispatcher-availability check and lock the verified component-to-cash chain with regression tests.

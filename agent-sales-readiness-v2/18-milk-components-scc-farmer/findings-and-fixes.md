# Findings and fixes — milk-components-scc farmer (v2)

Re-derived from current source. Every finding cites a file/symbol pair with its live caller chain or a committed artifact. Severities: Critical / High / Medium-High / Medium / Low / Info.

## Summary table

| ID | Severity | Finding | Stage |
|---|---|---|---|
| F-01 | Info (works) | Component/SCC/spoilage chain reaches cash; caller price/quality/temperature marks rejected. | 2, 3, 5, 6 |
| F-02 | Medium | `milkGrade` is label-only; grade does not change payable multiplier or acceptance. | 4 |
| F-03 | Medium | SCC sale dump at 400k pre-empts the 400–500k penalty band and the 750k rejection tier. | 3, 7 |
| F-04 | Low | `lactationCurveFraction` is a published helper with no production caller. | 2 |
| F-05 | Medium-High | No pre-sale component/SCC/grade/cold-chain observation; warm tank is a binary counter. | 1, 4, 5 |
| F-06 | Medium | `processor` standing is written but never consulted by the milk quote; no milk receivable visibility. | 6, 8 |
| F-07 | Medium | No committed milk-sale mechanic scenario or artifact; no persona-pure season evidence. | 8 |
| F-08 | Info | Runtime probe unavailable (`bun` absent, mount EIO); no result fabricated. | 1-8 |
| F-09 | Low | Profit prose drifts from the committed artifact figures. | 8 |
| F-10 | Info (works) | `milkAndBlock` is live on collect/detail/sale; cooler failure and withdrawal genuinely block volume. | 7 |

## F-01 — Info (works) — verified component-to-cash chain

- **Evidence:** `sellLivestockProduct` (`registry-livestock-sales.ts:190`) → `milkComponentPricing` (`:691`, `dairy-operations.ts:558`) → `milkSettlementMultiplier` (`dairy-operations.ts:487`) → `sccPriceAdjustmentCentsPerCwt` (`:513`, `calibrated-livestock.ts:191`) → `milkSettlementValueCents` (`registry-livestock-sales.ts:715`, `dairy-operations.ts:547`) → `milkSpoilageShare` (`:749-753`) → balanced ledger/cash (`:827-877`). Caller prices rejected at `:133-142,215-227`; caller quality/standing/temperature at `:199-213`.
- **Effect:** Butterfat, protein, SCC and cold-chain breaks genuinely change the posted cash/receivables amount; the engine quote is authoritative.
- **Fix:** None required. [[lat.md/livestock#Dairy and processing]]

## F-02 — Medium — milk grade is a label

- **Evidence:** `milkGrade` (`dairy-operations.ts:305-327`) computes grade from `milkComponentPricing().netMultiplier` and returns `multiplier: netMultiplier`, but the two callers (`registry-livestock-sales.ts:697-702`, `registry-livestock.ts:888-891`) use only `.grade` for result data; cash uses `milkPricing.netMultiplier` directly at `registry-livestock-sales.ts:715-719`.
- **Effect:** No independent grade premium, discount or rejection threshold; an agent cannot improve grade without improving components/SCC, and improving those already pays through the same number.
- **Fix:** Feed a grade-specific multiplier or acceptance gate into `milkSettlementValueCents`, or relabel the field as `gradeLabel` in docs/results. [[lat.md/enterprise-economics#Chains and sale paths]]

## F-03 — Medium — SCC tiers misaligned with the sale gate

- **Evidence:** `CALIBRATED_DAIRY.sccPenaltyMaxCellsPerMl = 500_000` and `sccRejectCellsPerMl = 750_000` (`calibrated-livestock.ts:133-135`); `sccPriceAdjustmentCentsPerCwt` applies them at `:203-222`. The sale handler dumps at `sccLimit: 400` (thousand/mL) (`registry-livestock-sales.ts:534,539-547`), so herd SCC >400k never reaches the price path. `antibioticScreenPositive` is never passed by `milkComponentPricing` callers (`:691-697`).
- **Effect:** The steepest SCC penalty and the rejection tier are dead at sale; the premium (≤100k) is effectively automatic after nightly decay.
- **Fix:** Align the sale dump threshold with `sccRejectCellsPerMl`, price the 350–750k band, and thread the antibiotic screen from herd state. [[lat.md/livestock#Dairy and processing]]

## F-04 — Low — dead lactation helper

- **Evidence:** `lactationCurveFraction` (`dairy-operations.ts:42`) has no reference in `src/` outside its definition; `dailyMilkKg` uses `calibratedPeakYieldKg()` (`registry-livestock-sales.ts:723`) instead. [[lat.md/livestock#Dairy and processing]] names it as part of the dairy model.
- **Effect:** A published helper is misleading; the documented Wood's curve lives in `calibrated-livestock.ts` (`woodLactationYieldLbPerDay`) instead.
- **Fix:** Remove the dead helper or wire it into `dailyMilkKg` and update the docs. [[lat.md/agent-readiness]]

## F-05 — Medium-High — no pre-sale dairy projection

- **Evidence:** `buildObservation` (`observe.ts:1179`) has no dairy-quality slice; `observe-views.ts:1428` publishes only a binary warm-tank/cooler count; `saleableLots` (`observe-views.ts:315-370`) uses crop grade discounts and reputation, not the milk component math.
- **Effect:** The agent cannot compare fat/protein targets, SCC tiers or cold-chain states before committing the lot; grade/SCC/spoilage are known only post-sale.
- **Fix:** Add a `dairyQuality` slice using `deriveMilkComponents` (`dairy-operations.ts:450`), `milkComponentPricing` (`:558`), `milkGrade` (`:305`), `tankDumpShare` (`:190`) and `milkSpoilageShare` (`:270`). [[lat.md/tool-catalog#Observation and memory]]

## F-06 — Medium — buyer standing cosmetic for milk

- **Evidence:** `recordSaleReputation(state, 'processor', revenueCents)` runs at `registry-livestock-sales.ts:877`; `reputationPriceMultiplier` (`reputation.ts:61`) is consumed only by `settledLotPriceCents` (`market-sale-paths.ts:123-135`) on crop/elevator paths, not by `sellLivestockProduct`. Scheduled pickups post to `receivables` (`:831-835`) without an observation of the receivable.
- **Effect:** Consistent high-quality milk sales cannot improve the processor terms, and the agent cannot see its milk receivable.
- **Fix:** Apply the processor reputation multiplier in the milk base revenue and surface scheduled receivables in observation. [[lat.md/community-welfare#Counterparty reputation]]

## F-07 — Medium — no committed milk evidence

- **Evidence:** `docs/reference/scripted-year-baseline.json` `mechanicScenarios` contains crop/futures/insurance scenarios but no `sell_product milk`; seed 1 `attempts[0]` is unprofitable (−470,673¢) with one harvested crop lot and no dairy lot count.
- **Effect:** No runtime-attested proof that the component/SCC/spoilage levers change a full year's cash.
- **Fix:** Add a `milk_quality_check` seed-1 mechanic scenario with cash deltas and verified `profitable` flags. [[lat.md/validity-evidence#Baselines]]

## F-08 — Info — runtime probe unavailable

- **Evidence:** `command -v bun` empty; `bun run farmbench run --driver scripted_farm_year --seed 1` → `bun: command not found` (exit 127); source reads intermittently raised `Input/output error`. No result fabricated.
- **Effect:** Findings are source/artifact-verified only.
- **Fix:** Re-run on a Bun 1.3.14 host and attach the seed-1 hash plus milk-sale result data. [[lat.md/validity#Nightly harness]]

## F-09 — Low — profit prose drift

- **Evidence:** `README.md:3` / `lat.md/validity-evidence.md:11` quote −478,835 / +945,707 / +1,469,650¢; artifact reports −470,673 / +883,993 / +1,511,275¢.
- **Effect:** Stale reference economics in prose.
- **Fix:** Regenerate prose from the artifact. [[lat.md/validity-evidence#Baselines]]

## F-10 — Info (works) — milking and sale gates

- **Evidence:** `milkAndBlock` (`dairy-operations.ts:334`) called at `registry-livestock.ts:731`, `livestock-cohorts.ts:981`, `registry-livestock-sales.ts:521`; block reasons mapped at `:535-547`; `tankDumpShare` full dump at `:722-727`.
- **Effect:** Withdrawal, high SCC and cold-chain failure genuinely block/dump saleable volume.
- **Fix:** None required (but see F-03 on thresholds and stage 7 on the sale-time clamp). [[lat.md/livestock-systems#Nutrition and growth]]

## Resolved since v1

- **v1 F-01 (sale-time spoilage haircut unreachable):** FIXED. `milkSpoilageShare` is applied at `registry-livestock-sales.ts:749-753` and reduces `revenueCents` before ledger posting; full dump handled at `:722-727`.
- **v1 F-02 (caller-supplied `tankTempC` bypasses gating):** FIXED. `tankTempC` is in `ignoredCallerArgs` (`registry-livestock-sales.ts:200-213`) and the tank temperature is derived from `herd.tankTempC` at `:498-505`.
- **v1 F-04 (SCC discount helper dead/contradictory):** PARTLY FIXED. `milkSccDiscountFactor` now has a live caller at `livestock-depth.ts:320`; `lactationCurveFraction` remains dead (F-04). Tier tables are unified through `BUYER_BAND`-style single-source `CALIBRATED_DAIRY` values.
- **v1 F-08 (no seeded milk evidence, doc drift):** STILL OPEN — no milk scenario in the artifact (F-07); numeric drift remains (F-09). The v1 "artifact profitable on all seeds" contradiction is resolved directionally: both docs and artifact now say seed 1 is unprofitable.
- **v1 F-09 (probe succeeded in v1 with EIO absent):** NOT REPRODUCED here — no `bun` on this host (F-08); v1 probe output is not reused as current evidence.

## Recommended fix order

1. F-05 — add the pre-sale `dairyQuality` observation slice.
2. F-02 — make grade a real settlement lever (or document it as label-only).
3. F-03 — align SCC thresholds with the calibrated tiers.
4. F-07 — commit a seed-1 milk-sale counterfactual.
5. F-06 — feed processor reputation into the milk quote and surface receivables.
6. F-04 — wire or remove `lactationCurveFraction`.
7. F-09 — refresh profit prose.
8. F-08 — re-run the probe on a Bun-equipped host.

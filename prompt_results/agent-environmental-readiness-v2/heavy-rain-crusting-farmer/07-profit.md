# Profit

## Scope

Does a fixed-seed 365-day year reward avoiding or replanting crusting, or is emergence loss cosmetic?

## What works

- **Crop economics are real and ledger-backed.** Planting charges seed and machine settlement, harvest creates graded lots, and `sell_spot` / `settle_elevator` credit the ledger; NAV and profit are computed from the same state (`scoring.ts#scoreFarmRun`). A 20.96% crust loss on a whole-field stand lowers `cumulativeQuality` and therefore harvested bushels, which is a real revenue loss; replanting adds a second seed purchase plus a later-planting yield penalty. *source-verified, runtime-probed.*
- **Crust/replant advice is priced in the refusal.** `plant_field` without `replant` returns `replantEconomics` (`feasible`, `expectedRecoveredYieldPerAcre`, `recoveredValueCentsPerAcre`, `replantCostCentsPerAcre`, `netBenefitCentsPerAcre`, `recommendation`) so an agent has a quantitative decision surface. *runtime-probed.*
- **The published reference artifact includes a `heavy-rain-crusting-farmer` lens row** with a positive NAV delta on seed 3 (54,392 cents). *source-verified (artifact).*

## What is broken or missing for an AI agent

1. **On the default zoned surface a fixed-seed 365-day year has no crusting cost to avoid or replant.** Because no zoned stand receives crust loss, the profit-maximizing action is identical to the no-crusting case: avoiding or replanting crusting cannot reward a year. Emergence loss is neither cosmetic nor consequential — it is absent. *runtime-probed, source-verified.*
2. **The published `heavy-rain-crusting-farmer` counterfactual is a proxy, not a crusting run.** `lifecycle-drivers-environmental.ts` line ~782 defines the lens as `fieldLens('heavy-rain-crusting-farmer', 'field.compaction + soil N', { compaction: 0, ...FERTILE }, { compaction: 0.9, ...DEPLETED }, ['replanted', 'crusted'])`. It differs only in compaction and soil nitrogen, not in rain, stand population or replant. The separate `paired-rain-crusting-farmer` spec (line ~1843) only rewrites `rainMmLast48h` and a synthetic `pairedCropStand` yield. Neither validates the live crusting mechanic, so the published delta should not be read as evidence that crusting/replanting pays. *source-verified.*
3. **The `REPLANT_REQUIRED` economics are unusable because of the units bug** (#2 in stage 5): on the 40-acre probe the advice reported `netBenefitCentsPerAcre: -359468` and `recommendation: "hold"` from a `replantCostCentsPerAcre` that was actually the whole-field total ($4,048/ac). That would steer an agent away from a replant even when it is economically right. *runtime-probed.*
4. **No profit attribution exists for the crusting decision.** Harvest summaries (`harvestSummaries`) carry revenue/cost/net but not a `crusting` source share, so an agent cannot learn from one season whether avoiding/replanting paid. *source-verified.*
5. **The existing scripted-year baseline reports negative profit and zero harvested crop lots for seeds 1–3** (`docs/reference/scripted-year-baseline.json`), so it provides no usable positive crusting-profit reference either. *source-verified.*

## Fixes

- Fix the zoned crust wiring (stage 3) before treating the lens as “live”; then add a real `heavy-rain-crusting-farmer` counterfactual that applies a real pre-emergence rain event and compares `plant_field` (control) vs a `plant_field(replant:true)`/avoided-planting arm through the same dispatcher timeline.
- Fix the replant economics units and include the actual seed book cost plus the later-planting yield delta; the `recommendation` should then be a valid profit decision.
- Consider adding a `crusting` loss share to `harvestSummaries` / `explain.yieldLimiters` so a season’s profit can be attributed.
- Note in the lens metadata that the current `field.compaction + soil N` arm is a proxy (`proxy: true`), so a positive delta is not misread as crusting profitability.

## Evidence

- Evidence classes: `runtime-probed`, `source-verified`.
- Probe: seed 1 legacy replant economics refusal; zoned no-crust run; direct `fieldWeather` rain enumeration.
- Reference: `docs/reference/scripted-year-baseline.json` and `src/farmbench/runner/lifecycle-drivers-environmental.ts` line ~782.
- Related docs: [`lat.md/scoring.md`](../../../lat.md/scoring.md), [`lat.md/crops.md`](../../../lat.md/crops.md).


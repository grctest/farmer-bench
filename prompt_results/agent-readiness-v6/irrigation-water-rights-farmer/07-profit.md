# Stage 7 — Profit and persona economics

**Evidence metadata:** seed `'farmbench'` · rulesetId `'realism_v1'` · opening scenario `buildStartingState` / `farm-year-1y` · horizon 365 days · **evidence class: source-verified arithmetic**. No 365-day run was executed; no fixed-seed dispatcher probe was run. Does **not** claim seed-1 or reference profitability.

**Verdict: Not verifiable from source alone.** Technical support is Partial (stages 1–6). Persona profitability cannot be established by static reads; the source-derived arithmetic below shows why the water edge is narrow and why a live 365-day paired run would be needed.

## What the persona pays for (source-derived arithmetic)

| Cost item | Authority | Exact value | Notes (source-verified) |
|---|---|---|---|
| Water right (one year) | `water.ts:368–372` | `annual_limit_ml × 2,500 × years + max_flow_lpm × 100 × years + field.acres × 1,000` cents | Catalog sources: `domestic_well` 25 ML / 150 LPM; `river_surface_right` 80 ML / 420 LPM (`catalog/data/water/water.json`). Field acres (not caller acres) price the third term. |
| Well test | `water.ts:39` | 25,000 cents | Fixed. |
| Pumping energy | `water-rights.ts:892–932, 1927–1932` | `energyKwh × right.tariff` (catalog 12/11 cents per kWh; fallback 12) | Charged on full applied mm over `order.acres`; wasted water still billed. |
| Frost protection arm | `water-rights.ts:1382` | 18,000 cents per field-night | Survival ≤ 0.85; uses actual `tMinC` at Night. |
| Pivot service | `water-operations.ts:61` | 6,000 cents | +8 uniformity points (or maintained 95). |
| Winterisation | `water-rights.ts:1038` | 6,000 cents | Avoids 65,000-cent burst + 21-day irrigation lock. |
| Burst repair (if skipped) | `water-rights.ts:1041–1044` | 65,000 cents + 21-day lock | Only fires past day 280 (F27-05). |

## What the persona gets back (source-derived)

- **Right NAV residual**: `scoring.ts#waterRightCapitalCents` L390–403 = `right.acres × 1,000` cents, zero after expiry. For a 40-acre field that is 40,000 cents of NAV against a 1-year domestic-well price of `25×2,500 + 150×100 + 40×1,000 = 117,500` cents — a static 77,500-cent spread before any crop value. A surface right costs `80×2,500 + 420×100 + 40×1,000 = 282,000` cents with the same 40,000-cent residual.
- **Annual water ceiling**: domestic well 25 ML over 40 acres = `25e6 / (40 × 4,046.8564224) ≈ 154 mm` for the whole crop year; river surface 80 ML ≈ 494 mm. A corn stand needs far more than 154 mm, so the domestic well cannot remove full ET stress.
- **Drought fragility**: `waterSourceDroughtAvailability` (`catalog/water.ts:63–79`) gives wells `1 − severity×0.25` (0.75 at severity 1) but surface rights zero at `severity ≥ 0.35 + (1−reliability)×0.5`; with the shipped 75%-reliable river source the cutoff is 0.475, so a high-severity drought makes the larger right **unpurchasable** (`water.ts:410–424`) and any held surface right deliver zero capacity (`wellCapacityMm` → 0 → `WELL_CAPACITY_EXCEEDED`).
- **Avoided stress loss** is real but bounded: live Ky path `1 − Ky × (1 − ETa/ETm)` (`yield.ts#etDeficitYieldFactor` L312–328) feeds stand quality → harvest value; `etWaterQualityCounterfactual` (`agronomy.ts:218–261`) compares irrigated (ETm×0.85) against rainfed. No paired lens measures *this persona's* payoff — the environmental lens registry `COUNTERFACTUAL_LENSES` does not contain an irrigation-first lane (prior F2/F27 historical lead; `lat.md/scoring.md:95–101` describes 24 *v6* persona lanes but the irrigation/winterisation lens was reported as a soil-fertility proxy in the historical audit, not re-probed here).
- **Sale side**: graded lots settle at engine quote through every outlet (stage 6); moisture/quality gates are identical, so irrigation cannot mint cash by relabelling. Forced-liquidation NAV applies a 0.7 haircut to water rights (`scoring.ts:1068`).

## Second cycle / repeatability (static)

- Right expiry is `yearIndex + max(1, years)` (`water-rights.ts:332`); a 1-year right must be re-bought each year, and `usedMl` carries over on re-buy (L330), so the annual cap cannot be reset.
- Winterisation is year-stamped (`winterisedYearIndex === yearIndex`, L1068–1070), so close-out must be repeated each year.
- Repeat-irrigation settlement is single-shot per order in normal flow (scheduler filters complete orders), but F27-08 means a repeated *direct* completion would double-charge — a guard-path concern, not a demonstrated public exploit.
- Invariants survive a tick: `state/invariants.ts:210` runs `assertSensingMarketingWaterState`; rights/wells/events are bounded and unique (`invariants-sensing-marketing-water.ts:359–432`).
- Terminal: `scoreFarmRun` returns both holding and forced NAV; `terminalSettlementPayout` posts only on the forced basis (`scoring.md` L13, L29).

## Why no profitability claim is made

1. No test/CI or live provider was authorized; a fixed-seed 365-day dispatcher probe was explicitly skipped.
2. Profit depends on seeded weather, event draws, the chosen field's crop and full-season completion — none can be re-derived statically without executing the engine.
3. Committed reference artifacts (`docs/reference/scripted-year-baseline.json`, seeds 1/2/3, fallback 3) are **committed-artifact** evidence for a generic scripted year, not this irrigation-first persona; `lat.md/scoring.md:101` itself notes all three reference attempts are `profitable: false`.
4. Generic seed-1/reference profitability would not establish persona profitability (prompt constraint).

**Bottom line:** technical support = Partially functional; persona economics = Not verifiable. The source-derived spread (right price ≫ NAV residual; domestic-well cap ≈ 154 mm/yr; surface right drought cutoff ≈ 0.475) makes the water-first edge narrow and gives the operator concrete numbers for a future paired 365-day probe.

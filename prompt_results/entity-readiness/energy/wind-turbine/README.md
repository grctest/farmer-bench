# Wind turbine site - individual-entity readiness audit

**Entity:** one `wind` energy site (a field converted to a turbine installation).
**Prompt:** `prompts/plan-prompt/energy-02-wind-turbine.md`
**Repo:** `/workspace/farmer-bench` (TypeScript under `src/farmbench`).
**Evidence base:** current source read directly, `lat.md/` design docs, committed tests read as artifacts (never executed). No runtime probe was authorised or performed, so runtime behaviour is "not re-probed" throughout.

**Persona record (declared, not executed):** seed `wind-audit-0`, ruleset `standard`, opening scenario `standard`, horizon 365 days plus a second year for durability. The agent converts one empty field to `wind`, pays capital and decommission, waits for the annual settlement, sells exports and tracks NAV. The seed is for reproducibility only; no claim depends on running it.

## Overall verdict

**Partially functional.**

The wind site shares the energy engine with solar: catalog-backed technology, real field+structure conversion, a wind-specific generation branch (`capacityKw x performanceRatio x 8760 x windMultiplier`), once-keyed annual settlement, a real export meter, NAV structure and decommission payable, and one retirement path. It is not fully functional because conversion accepts occupied fields, staged conversion blocks the whole field, settlement is not tied to ownership time and has no deadline alert, the export receivable can stand unsettled, and the published per-acre wind revenue is far above what the metered physics pays at the Ames reference wind speed.

- **Technical support:** **Partially functional.** Loop is wired end to end; defects are gates, observability and calibration.
- **Economic viability:** **Not established.** At a season mean wind near the daily generator's ~3.5-4 m/s, `windResourceMultiplier` gives ~0.58-0.67, so 1 acre meters ~10,700-12,300 kWh -> ~86,000-98,000c gross at 8c/kWh against 1,400,000c capital and a published 160,000c/acre. That is source arithmetic, not a seeded run; a windy regime year can reach higher multipliers.

## Severity counts

**Critical 0 / High 0 / Medium 5 / Low 7** (12 findings; see `findings-and-fixes.md`).

## Stage matrix

| # | Stage | Verdict | Evidence class |
|---|---|---|---|
| 1 | Identity and economics | Fully functional | source-verified |
| 2 | Field conversion and structure | Partially functional | source-verified |
| 3 | Generation physics | Fully functional | source-verified |
| 4 | Weather dependence | Partially functional | source-verified |
| 5 | Contract settlement | Partially functional | source-verified |
| 6 | Export meter and power | Fully functional | source-verified |
| 7 | NAV, decommission and resale | Partially functional | source-verified |
| 8 | Observation and alerts | Partially functional | source-verified |
| 9 | Failure modes and recovery | Partially functional | source-verified |
| 10 | Profit, invariants and repeatability | Partially functional | source-verified |

## Findings (summary)

1. **EN-WIN-01 (Medium)** - conversion refuses only a live crop stand or an existing energy use; perennial blocks, conservation easements, ponds, pasture and protected structures survive on the converted field (and land-enterprise enrollment does not exclude energy fields).
2. **EN-WIN-02 (Medium)** - a staged conversion writes whole-field `energyUse`, so all unconverted acres stop cropping while only the staged acres earn.
3. **EN-WIN-03 (Medium)** - the season wind total is always a full 365-day year regardless of installation day, and there is no Night caller or deadline alert; a skipped year is silently forfeited.
4. **EN-WIN-04 (Medium)** - the export meter is a standing receivable settled only by an explicit second tool call; no alert prompts it.
5. **EN-WIN-05 (Medium)** - the published 160,000c/acre wind revenue implies a ~6.5 m/s mean wind; the daily generator's expected mean is ~3.5-4 m/s, so the metered contract pays roughly 55-65% of the advertised figure and the published payback (8.75 yr) is optimistic. Source arithmetic, not a run.
6. **EN-WIN-06 (Low)** - the conversion response's `navDeltaCents` counts one year of revenue as an asset and disagrees with `computeNav`.
7. **EN-WIN-07 (Low)** - `energyCapacityFactor` reaches generation but not NAV; the status row implies it prices the asset (the prompt's WI-02 observability half).
8. **EN-WIN-08 (Low)** - `energyExport` slice's digester disjunct is dead (`digesterNavDeltaCents()` is exactly 0).
9. **EN-WIN-09 (Low)** - the `site` alias is admitted for `convert_field_to_energy` but never read or echoed.
10. **EN-WIN-10 (Low)** - `CLEAR_SKY_SOLAR_MEAN_MJ` is duplicated privately; `catalogPowerPrices` has no production caller supplying a catalog.
11. **EN-WIN-11 (Low)** - rejection guidance incomplete (cap names no enabling tool, duplicate settlement gives no next-year hint, `data.conditionFactor` reports only the first site, `lastSettledSolarMjTotal` is stamped on wind sites).
12. **EN-WIN-12 (Low)** - `windSeasonMeanMs` returns the 6 m/s reference when no reading resolves, which settles at multiplier 1.0 instead of the 0.4 floor; the applied multiplier is only visible after settlement (`lastSettledWindMultiplier`), never as a prospective status value.

Re-derived as **resolved** in current source: retirement releases the payable once, clears `energyUse` and removes site records; the wind multiplier is persisted and invariant-bounded.

## Files

- `README.md`
- `stage-01-identity-and-economics.md` ... `stage-10-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`

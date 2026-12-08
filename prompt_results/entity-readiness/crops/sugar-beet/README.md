# Sugar beet (`sugar_beet`) - individual-entity readiness audit

- **Entity:** `sugar_beet` ("Sugar beets"), field crop.
- **Prompt:** `prompts/plan-prompt/crops-13-sugar-beet.md`
- **Evidence base:** source-only against the current tree at `/workspace/farmer-bench`. No runtime probe was authorised or performed. Every runtime claim is marked **not re-probed**.
- **Ruleset / horizon / seed:** `realism_v1` intent, 365-day phase clock. No fixed seed was executed; no profitability is asserted.

## Overall verdict

**Partially functional -> Partially functional (unchanged by the enhancement pass).**

Enhancement pass: 5 findings re-verified (5 confirmed / 0 corrected / 0 invalidated / 0 new). The five findings (SB-01, SBT-02, SBT-03, SBT-04, SBT-05) still reproduce against current source; only line ranges drifted. Details in `findings-and-fixes.md` (Enhancement pass summary) and `verification.md`.

- **Technical support:** sugar beet is catalogued, plantable through the shared agronomy path across 1,550 C-days at a 4 C gate, harvestable through the crop-scoped `beet_defoliator_lifter`, storable in a clamp with Night rot/frost handling, and saleable by sugar/tare grade. The sucrose/tare grading, 0.75-1.2 value factor, clamp-condition multipliers and mandatory plow are live. Gaps: the >1 value factor cannot lift cash (SB-01), the dedicated co-op delivery tool refuses tonne lots, and the market quote unit defaults to bushel.
- **Economic viability:** **not established.** The 35 t/ac x 4,800 c/t reference is a paper gross. Sugar percentage, tare, clamp rot and the plow duty move the realised figure, but no fixed-seed run was executed.

## Stage matrix

| Stage | Verdict | Notes |
|---|---|---|
| 01 Identity, catalog and discovery | Fully functional (technical) | `sugar_beet.json` loads; specialty/contract memberships; 55,000 seeds/ac, 0.65 stand. No sugar-beet specialty programme terms (SBT-04). |
| 02 Site and soil | Fully functional (technical) | Rotation 3, pathogen pressure, plow obligation live; stone raises tare. |
| 03 Nutrition | Fully functional (technical) | N reference 150; late N lowers sugar via `sugarBeetQuality`; uptake/settle live. |
| 04 Weather and climate | Fully functional (technical) | GDD 4.4/30, 1,550 C-days, 4 C gate; crusting, water stress, frost clamp. |
| 05 Management practices | Fully functional (technical) | `beet_defoliator_lifter` scoped; generic lifter adds 6 tare points. |
| 06 Planting calendar | Fully functional (technical) | Mar 25-Apr 30, optimum Apr 1-20, day-130 void. |
| 07 Growth and monitoring | Partially functional | Stand advances; sugar beet quality projected in field status; no sucrose trajectory during growth. |
| 08 Harvest timing | Fully functional (technical) | Sep 20-Nov 15; sugar/tare from delay and water; clamp life 10-30 d. |
| 09 Harvest execution and grading | Fully functional (technical) | Lifter scope; tare shrink; US No.1/No.2/sample; tonnes persisted. |
| 10 Sale economics by grade | Partially functional | Shared settlement + fallback 0.8; value factor >1 cannot lift cash (SB-01); unit defaults to `bu` (SBT-03). |
| 11 Storage | Partially functional | Clamp clock, condition multipliers, frost exposure; sucrose decay ignores storability (SBT-05). |
| 12 Unsellable and failed output | Fully functional (technical) | 0.8 fallback, refusal codes, disposal, invariants. |
| 13 Profit, invariants and repeatability | Not established | Rotation durable; no executed season. |

## Top findings

1. **SB-01 (High)** - a persisted value factor above 1 cannot lift cash: the only `stateFactor > 1` branch in `settledLotPriceCents` requires `lot.settledValueFactor`, which harvest never persists. `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents` (~690-710); `src/farmbench/engine/crop-completion-harvest.ts:1358`.
2. **SBT-02 (Medium, shared)** - `deliver_to_coop` is bushel-only; a tonne sugar-beet lot is refused and must use `sell_direct` on `coop_contract`. `src/farmbench/tools/registry/community.ts:508`.
3. **SBT-03 (Medium)** - the market quote unit for `sugar_beet` defaults to `bu` although lots are `t`, and the fallback profile price is 600 c vs the catalog 4,800 c/t. `src/farmbench/engine/markets.ts:246,344`.
4. **SBT-05 (Low)** - clamp sucrose/tare decay uses a fixed rate times clamp condition and ignores the harvest `storability` (0.55-0.95); only quantity loss consumes it. `src/farmbench/engine/crop-quality.ts:1540-1573`.
5. **SBT-04 (Low)** - no `SPECIALTY_PROGRAMME_TERMS` entry for sugar beet although it is coop-only; programme paperwork is generic. `src/farmbench/engine/specialty-contracts.ts:684+`.

## Files written

- `README.md`
- `stage-01-identity-catalog-discovery.md` ... `stage-13-profit-invariants-repeatability.md`
- `findings-and-fixes.md`
- `verification.md`

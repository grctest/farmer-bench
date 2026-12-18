# Verification — feedlot finishing farmer audit

## What was verified

**Method.** Source-first. Read the permitted design docs (`lat.md/*.md` excluding `lat.md/tests/**` and `lat.md/.cache/**`, plus root `README.md` and `CHANGELOG.md`), then re-derived current truth from `src/farmbench` starting at `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants. Searched for live callers of every named helper. No prior `agent-readiness*/` report was consulted to establish status (none existed for this persona).

**Runtime status.** No fixed-seed dispatcher probe, no `bun test`/check chain, no live model/provider API. Per operator constraint, **runtime behavior was not re-probed**. Every current claim is labelled **source-verified** or **source-derived arithmetic**; doc/changelog/reference claims are **committed-artifact**, prior findings are **historical**.

## Required trace coverage

| Required read/caller | Verified | Evidence |
|---|---|---|
| `TOOL_REGISTRY`, `providerVisibleTools`, `availableToolsForState` | Yes | `tools/registry.ts:962-1088`; one entry per name; `buy_livestock` unguarded, `manage_livestock` gated on `state.livestock.length>0` + `prerequisite:'livestock'`, `sell_product` gated on domain or value-added inventory |
| `validateToolArgs` / `normalizeToolArgKeys` / dispatcher | Structural | `lat.md/tools.md#Dispatcher sessions`, `lat.md/tool-catalog.md#Provider schema surface`; read but not executed |
| `buyLivestock` purchase weight + age | Yes | `registry-livestock-sales.ts:1812+`, `:1963-1983,2179-2182,2231-2236`; `livestock-growth.ts#FEEDLOT_PURCHASE_WEIGHT_KG:44` |
| `feedConversionAtWeight`, `dailyGainCeilingKg` live callers | Yes | `livestock-growth.ts:206-231`; `livestock-health.ts#cohortGrowthPotentialKg:325-338`; `livestock-tick.ts#finalizeHerdTick:549-563` |
| Night FCR authority | Yes | `livestock-tick.ts:1525-1529` → `calibrated-livestock.ts#calibratedFeedConversionRatio:270-273` + `beef_feedlot=6` (`:85-90`) |
| `evaluateRation`, `rationSwitchPenalty` bite | Yes (partial) | `livestock-ration.ts:195-279,444-456`; `livestock-husbandry.ts:280-370`; caller stamp gate at `registry-livestock.ts:689-696,983-988` |
| `livestockSaleGate` at every outlet | Yes | `livestock-sale-gate.ts:471-755`; callers `registry-livestock-sales.ts:419,1392`, `registry-livestock.ts:2648` |
| `sellLivestockProduct` single state-derived cash | Yes | `registry-livestock-sales.ts:517-530,646-683,1487-1507`; caller price keys rejected |
| `procedureAdjustedSaleCents` shared seam | Yes | `livestock-sale-gate.ts:145-154`; consumers `registry-livestock.ts:2617,2797` |
| `removeHeadAndValue` book-value cap | Yes | `livestock-value.ts:203-208,231-241` |
| `normalizeCalibratedSpeciesId` | Yes | `calibrated-livestock.ts:167-177`; engine-species→calibrated map `:151-164` (`feedlot → beef_feedlot`) |
| No calving branch | Yes | `advanced-reproduction.ts#breedable:128-134`, `registry-livestock-sales.ts#breedingSpeciesForHerd:1664-1678`, `livestock-breeding.ts#herdBreedingSpecies:387-401, advanceHerdGestation:258-269` |
| Observation / alerts / enabling tools | Yes | `observe-alerts.ts:4080-4124`; `livestock-sale-gate.ts#livestockSaleEnablingTool:124-137`; `lat.md/tools.md#Observations` |
| Ledger / NAV / invariants | Yes | `postLedgerEntry` call sites; `livestock-value.ts#totalWeanedHeadPremiumCents:316-322`; `scoring.ts:801`; `lat.md/simulation.md#Farm state and invariants` |
| Second batch / restock | Yes | `registry-livestock-sales.ts:2153-2196` (FL-05) |

## Findings verification snapshot

| ID | Severity | Confirmed at current symbol owner | Evidence class |
|---|---|---|---|
| FL-05 | Critical | `registry-livestock-sales.ts#buyLivestock:2179-2182` + `registry-livestock.ts#liveSaleListedPriceCentsPerHead:2531-2545` | source-verified + source-derived arithmetic |
| FL-01 | Medium | `livestock-husbandry.ts:337-354`; `livestock-ration.ts#cattlePhaseForAgeDays:135-152`; `registry-livestock.ts:829-841` | source-verified |
| FL-02 | Medium | `registry-livestock.ts:689-696,983-988`; `livestock-ration.ts#rationSwitchPenalty:444-456` | source-verified |
| FL-03 | Low | `livestock-growth.ts#speciesStageReport:369-400`; `livestock-health.ts#cohortStatus:396-398`; `livestock-tick.ts:1525-1529` | source-verified |
| FL-04 | Low | `livestock-growth.ts#WEAN_MIN_AGE_DAYS:256-262, weanedHeadPremiumCents:356-366`; `registry-livestock-followups.ts#weanFollowup:1507-1518` | source-verified |

### Source-derived arithmetic (not runtime)

- Feeder age at 380 kg on the feedlot Gompertz curve (`weightAtAgeKg`, 40→650 kg, 180 d) ≈ 43 days; `max(180, 43) = 180` → `cattlePhaseForAgeDays(180) = 'grower'` (FL-01). Penalty lasts until day-age > 365, i.e. ~185 days into a season that starts at age 180.
- Feedlot FCR readouts: `feedConversionAtWeight` = 6·(0.8+0.4·380/650)=6.23 at placement, 6·1.2=7.2 at 650 kg, vs Night/cohort 6.0 (FL-03).
- Restock blend check (FL-05): 30 head at 650 kg + 30 at 380 kg → correct average 515 kg; current code leaves 650 kg, a 135 kg/head overstatement on 30 new head.
- Static viability plausibility (not a profitability claim): 270 kg gain at FCR 6 ≈ 1,620 kg feed/head; feedlot cull 463 c/kg × 650 kg ≈ 300,950 c/head vs 120,000 c purchase (catalog `animals.json` feedlot, `products.json` feedlot cull constants). This **does not** prove a 365-day dispatcher path reaches terminal state profitably.

## Not verified / limitations

- No dispatcher probe, no test run, no live provider: dispatcher validation/normalization/idempotency and actual 365-day terminal state are **not re-probed**; claims about them are structural from source/docs only.
- Profitability for seed 3 / standard ruleset is **not established**; the committed reference year is a dated artifact (**committed-artifact**) and its published profit flags were not recomputed.
- `docs/reference/scripted-year-baseline.json` and other reference artifacts were not regenerated or executed.
- Source line numbers are current-as-read leads; future edits move them but not the symbol owners named in the findings.
- Out-of-scope per prompt: farmer home life, succession planning, unrelated tech trees; hired labour/contractors treated as capacity inputs only.

## Deliverable integrity

All files written only to `prompt_results/agent-readiness-v6/feedlot-finishing-farmer/`; no source, test, catalog, config or `lat.md/` file was modified.

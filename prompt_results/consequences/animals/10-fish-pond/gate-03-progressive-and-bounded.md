# Gate 3 — Progressive and bounded

Repeated nights worsen damage under clamped rates with integer settlement and no arbitrary reset.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Repeated `manage_fish_pond(ration)` choices and repeated skipped-care nights; `ration` accepted as `plan`/`under`/`over`, invalid values coerced to `plan`. | `src/farmbench/tools/registry/crop-animal-expansion.ts` lines 678-687 |
| Registration/availability predicate | `manage_fish_pond` phase `M/A/E`; Night progression has no tool predicate — it is a standard system. | `src/farmbench/tools/registry.ts#TOOL_REGISTRY`; `src/farmbench/engine/systems.ts#standardSystemNames` |
| Handler | `careForFishPond` sets `ration` and `+10` health per paid call; repeated calls stack both the charge and the heal (see finding F-07). | `src/farmbench/engine/animal-enterprises.ts#careForFishPond` lines 941-952 |
| Engine mutation | `mortality = FISH_DAILY_MORTALITY_RATE (0.005) * (1 + stress)`; `stress = (100-health)/100 + (hotDry?0.5:0) + effectiveShortage*0.5`; `ration:'over'` adds `0.2` shortage and `-3` health; `ration:'under'` adds `0.5` growth/day instead of `1`; growth needs `healthPct >= 50`. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 515-550, `#FISH_DAILY_MORTALITY_RATE` |
| Scheduler/Night caller | One settlement per `night` phase per day; growth/day is capped so wall-clock cannot mature a stunted pond (`growthDays` is Night-driven). | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus` lines 306-316; `src/farmbench/engine/systems.ts#createAquacultureSystem` |
| Persisted state | `healthPct` clamped `[30,100]`; `survivalPct` clamped `[40,100]`; `growthDays` capped at `FISH_GROWTH_DAYS` (120); `fingerlings` integer via `Math.round`. | `src/farmbench/engine/animal-enterprises.ts#FishPondState`, `#advanceAquacultureNight` lines 519-550 |
| Observation/alert | `lateHarvestMortalityEstimatePct` in status compounds `(1 - 0.005)^(growthDays - 120)`; `POND_HEALTH_ALERT` at survival <70 or health <60; `POND_HARVEST_READY` at 120 growth days. | `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `#advanceAquacultureNight` lines 594-600 |
| Recovery action | `manage_fish_pond` can restore health by +10/paid call; a `ration:'under'` stunt is not undone by later full-growth days already lost. | `src/farmbench/engine/animal-enterprises.ts#careForFishPond`, `#advanceAquacultureNight` line 549 |
| Buyer/disposal gate | Each night's integer deaths accrue `deaths * POND_MORTALITY_DISPOSAL_CENTS_PER_FISH (5)` into a single disposal posting; no lot is minted for dead fish. | `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight` lines 544-577 |
| Ledger/NAV settlement | Disposal is posted once per Night when `mortalityDisposalCents > 0`, debiting `losses`, crediting `cash`; value basis of survivors is set at harvest only. | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/animal-enterprises.ts#harvestFishPond` lines 843-847 |

Verified bounds: health floor `30` stops further health decline, survival floor `40` stops further death/disposal debt once reached, and growth caps at `120`. These are intentional clamps, so total depopulation and unbounded integers are impossible by construction. A pond whose health falls below `50` stalls growth permanently until paid care lifts it.

- **MISSING — disease progression rate or pathogen pressure that compounds independently of health/water shortage.**

Verdict: Fully functional
Evidence class: source-verified

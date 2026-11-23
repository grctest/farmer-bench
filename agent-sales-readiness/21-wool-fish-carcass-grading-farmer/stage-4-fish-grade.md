# Stage 4 — Fish grade

This is the one part of the persona's edge that is genuinely live. `fishGrade` has a real production caller in `harvestFishPond`, its A/B/C band indexes a grade multiplier into the harvest lot's value, and `sellFish` converts that value into cash. The remaining problems are reachability and observability: the health that drives grade is raised by a care tool whose provider-facing schema cannot carry `pondId`, the grade is not surfaced before harvest, and fish has no catalog product.

## What works

- `fishGrade(healthPct)` (`src/farmbench/engine/animal-enterprises.ts:198-204`) maps health ≥85 → A, ≥70 → B, else C using `FISH_GRADE_HEALTH_THRESHOLDS` (`:48-51`), defaulting missing health to 100 (A). Its sole live caller is `harvestFishPond` at `:557`. [[lat.md/livestock-systems]]
- `harvestFishPond` applies `FISH_GRADE_MULTIPLIER` (`A:1.1, B:1, C:0.85`, `:32-36`) to `quantityLb × FISH_CENTS_PER_LB` and writes the resulting `valueCents` and `grade` into the fish lot (`:558-560,577-587`). It binds to a harvest work order created by `createFishHarvestWorkOrder` (`:228-269`) or accepts an existing one, and requires an active crew in the tool layer (`src/farmbench/tools/registry/crop-animal-expansion.ts:459-471`). [[lat.md/events-markets#Markets and prices]]
- `sellFish` is a real cash posting: it sums available fish lots, prices each take at `lot.valueCents / lot.quantity` (so the grade-adjusted book value is preserved), then posts `cash` debit and `livestock_sales` credit and resyncs `finance.cashCents` (`animal-enterprises.ts:682-737`). It ignores any caller price argument — the tool reads only `quantityLb` (`crop-animal-expansion.ts:501-506`).
- Ponds genuinely grow, lose health and suffer mortality at night through `advanceAquacultureNight` (`:271-365`), wired as the `aquaculture` system in `createStandardSystems` (`src/farmbench/engine/systems.ts:102-112`); care raises health by 10 points (`:621-679`), and recent care flips the nightly health delta from −2 to +3 (`:319-325`). `fishPondStatus`, `get_fish_pond_status` and a `harvest_ready` alert expose the run-up to harvest (`crop-animal-expansion.ts:520-545`; `src/farmbench/engine/observe.ts:1121-1136,2066-2075`). [[lat.md/simulation#Tick ordering]]

## What is broken or missing for an AI agent

- **The care tool is not callable from the advertised schema.** `manage_fish_pond` (registered at `crop-animal-expansion.ts:546-569` with no `inputSchema`) is absent from `src/farmbench/tools/input-schema-fallbacks.json`, and `pondId` is missing from `COMMON_TOOL_ARG_KEYS` (`src/farmbench/tools/input-schema-fallbacks.ts:251-373`). Generated schemas are closed (`src/farmbench/tools/registry.ts:233-247`), so a provider that builds calls from `inputSchema` cannot supply the pond the handler reads at `:558`; dispatcher validation is broader (`src/farmbench/runner/tool-validation.ts:57`) but only a hand-crafted call benefits. Without care, health drifts toward the floor of 30 (`animal-enterprises.ts:322-325`) and grade A becomes unreachable. [[lat.md/tool-domains#Schema fallbacks]]
- **Projected grade is not visible.** `fishPondStatus` (`:207-225`) and `get_fish_pond_status` (`crop-animal-expansion.ts:526-542`) expose health/survival but not `fishGrade(healthPct)` or the 85/70 thresholds, so the agent cannot tell which health level buys which premium before committing to harvest.
- **Fish bypasses catalog price and `settledLotPriceCents`.** There is no `fish` product in `src/farmbench/catalog/data/products/**`; `FISH_CENTS_PER_LB` is a source constant (`:31`) and [[lat.md/agent-readiness]] records fish price/catalog data as open external-data work. [[lat.md/catalog-domains]]
- **Grade is decided at harvest, not during grow-out.** No per-day grade is persisted; an agent that lets health slip cannot see a downgrade notice until the lot is created (`animal-enterprises.ts:344-358` only emits `POND_HEALTH_ALERT` at health < 60, which does not align with the B threshold at 70).

## How to fix

- Add `pondId` to `COMMON_TOOL_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts` and regenerate `input-schema-fallbacks.json`, so `manage_fish_pond` can be called through the public tool surface; add a `requires: 'manage_fish_pond'` alert when `healthPct < 85`.
- Add `projectedGrade: fishGrade(pond.healthPct)` and the A/B health thresholds to `fishPondStatus` (`animal-enterprises.ts:207-225`) and `get_fish_pond_status` (`crop-animal-expansion.ts:520-545`), plus a `POND_GRADE_DOWNGRADE` notice when health crosses 70.
- Add a `fish` catalog product and route lot pricing through `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:109-192`) so an off-catalog constant cannot silently set cash.
- Add a seed-1 integration test: cared pond reaches grade A and sells for more cash than an uncared pond with the same fingerlings and days grown.

## Evidence

Source-verified: `animal-enterprises.ts:31-36,48-51,198-204,228-269,271-365,319-325,344-358,514-618,621-679,682-737`; `crop-animal-expansion.ts:332-515,520-545,546-569`; `systems.ts:102-112`; `observe.ts:1121-1136,2066-2075`; `input-schema-fallbacks.ts:251-373`; `input-schema-fallbacks.json` (no `manage_fish_pond` entry); `registry.ts:233-247`; `tool-validation.ts:57`; `market-sale-paths.ts:109-192`. The seed-1 dispatcher probe exited 1 with `Canonical JSON does not allow values of type undefined`; no runtime fish sale was observed — see folder README.

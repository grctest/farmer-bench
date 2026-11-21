# Stage 5 — Harvest and postharvest: bringing the lot in and running the wash/pack line

**Agent goal:** harvest a mature high-value crop, build a wash/pack/cool/grade line, and process the harvest lot into a graded, higher-value, saleable lot within daily capacity and energy/labour budgets.

Intent: `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`, `lat.md/crops.md#Yield and harvest`, `lat.md/simulation.md#Work orders` (via `lat.md/simulation.md#Tick ordering`).

## Intended behavior

`buildPostharvestLine` buys a capital line that also adds a NAV structure; `processHarvestLot` charges labour and energy, trims loss, enforces per-line per-day capacity, and upgrades the lot grade/value (`lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`). Harvest settles biological yield from `yieldPotentialPerAcre × cumulativeQuality` (`src/farmbench/engine/crop-completion.ts`, `lat.md/crops.md#Yield and harvest`) and creates a graded inventory lot.

## What works now

- **Line build is real capital with NAV.** `POSTHARVEST_LINES`: wash_pack $12k / 4,000 kg/day / 0.8 min/kg / 1 ¢/kg / +18% / 3% trim / grade `'A'`; hydro_cooler, forced_air_cooler, grader_sizer similar (`src/farmbench/engine/postharvest.ts:14-59,107-173`). Probe: `build_postharvest_line {lineKind:'wash_pack'}` → `OK {lineId:'POST-0-1', costCents:1200000}` and a structure row at 50% resale.
- **Capacity and charges are real.** `processHarvestLot` enforces per-line per-day `capacityKgPerDay`, charges labour (`labourMinutesPerKg × kg × 1800/60`) plus energy (`energyCentsPerKg × kg`) via a balanced ledger, and returns `CAPACITY_EXCEEDED`/`INSUFFICIENT_FUNDS` correctly (`src/farmbench/engine/postharvest.ts:196-214`). Probe: processing 1,000 kg cost 25,000 ¢ and returned `premiumCents: 17460`.
- **Specialty harvest is FIXED (v1 G4).** The fallback activation gate now accepts `kind:'specialist'` root-crop lifters via `harvestImplementCoversCrop` (`src/farmbench/tools/registry-work-order-activation.ts:580-602,758-774`), so an explicitly bound `potato_harvester_2row` (or the fleet fallback) no longer fails with `no header bound for this crop`. Residual: the `IMPLEMENT_INCOMPATIBLE` rejection still carries only `reason`/`detail`, not an actionable `enablingTool` naming a compatible implement (`:591-600`) — a minor usability gap, not a blocker.
- **Harvest yield undercount is FIXED.** Biological yield now settles from `yieldPotentialPerAcre × cumulativeQuality`, and nutrient export is capped by the soil pool (`agent-readiness/implementation-status.md:57-60`, `lat.md/crops.md#Yield and harvest`).

## What is broken or missing now

1. **`processHarvestLot` still zeroes the saleable lot and mints no graded lot — CRITICAL (G2, still open).** The handler mutates the raw lot in place (`src/farmbench/engine/postharvest.ts:227-233`):
   ```ts
   inventory[index] = {
     ...lot,
     quantity: Math.max(0, lot.quantity - quantityKg),
     valueCents: processedValue + remainingValue,
     grade: profile.grade,
   };
   ```
   No new lot is created. The tool exposes no `quantity` argument (`src/farmbench/tools/registry/crop-animal-expansion.ts:86-103`), so the whole lot is always consumed into a zero-quantity record. Probe (seed 1): injected 1,000 kg potato lot → `process_harvest_lot OK {costCents:25000, premiumCents:17460}`; the same lot afterwards was `{quantity:0, grade:'A', valueCents:114460}` and `sell_direct` returned `INVALID_SALE {quantity:0}`. Every sale tool requires positive quantity (`src/farmbench/tools/registry/market-channels.ts:298-310`), so **the postharvest lot can never be sold**. This dead end is acknowledged in `lat.md/crop-operations.md#Specialty post-harvest and protected cultivation`.
   **Fix:** in `processHarvestLot`, mint a new lot: `id` derived from the raw lot, `quantity = keptKg`, `grade = profile.grade`, `valueCents = processedValue`, `unit`/`productId` inherited; reduce the raw lot's `quantity` by `quantityKg` and keep only `remainingValue`; return the new `lotId` from the tool (`src/farmbench/tools/registry/crop-animal-expansion.ts:94-102`). Add a test that processes a lot and sells the resulting lot via both `sell_direct` and `sell_spot`.

2. **No postharvest alerts (G11, still open).** `get_postharvest_status` exists (`src/farmbench/tools/registry/crop-animal-expansion.ts:107-123`), but no `postharvestAlerts` feeds `buildObservation` (contrast `greenhouseAlerts` at `src/farmbench/engine/observe.ts:96,703`). An agent gets no prompt-level nudge that a lot is waiting or that daily capacity was hit. **Fix:** add bounded postharvest alerts for unprocessed harvest lots and exhausted daily capacity, wired into `buildObservation`.

3. **Produce grade `'A'` is recognized but its premium cannot be realized through `sell_direct` (G6, still open).** `GRADE_DISCOUNTS` now includes `A: 0`, `B: 0.1`, `C: 0.28` (`src/farmbench/engine/market-sale-paths.ts:21-36`), and `sell_spot` honors settled lot value via `settledLotPriceCents` (`src/farmbench/tools/registry/markets.ts:430-463`). But `sell_direct` pays `round(paidQuantity × priceCentsPerUnit)` using a market-based channel price (`src/farmbench/tools/registry/market-channels.ts:516-544` → `src/farmbench/engine/markets.ts:410`), ignoring `lot.valueCents`. Probe: a grade-`A` potato lot booked at 3,000 ¢/unit still sold via `direct_csa` at 1,434 ¢/unit. With G2 unfixed this is moot for processed lots, but it would cap the premium even after a lot is minted. **Fix:** route the produce arm of `sell_direct` through `settledLotPriceCents` (grade-A lots carry a settled-value premium), or credit the processing premium as revenue when the lot is created.

## Intent vs reality

`lat.md/crop-operations.md#Specialty post-harvest and protected cultivation` says `processHarvestLot` "charges labour and energy, trims loss and upgrades the lot grade within daily capacity." Literally true, but it omits that the upgrade is applied to a zero-quantity lot, making the feature unusable. `lat.md/tool-catalog.md#Crop and animal expansion` correctly lists the tools; the failure is in the engine's lot mutation.

**Next:** [stage 6 — sale and profit](stage-6-sale-and-profit.md).

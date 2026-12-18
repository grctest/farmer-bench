# Stage 4 · Fish grade

**Lens question:** find live callers of `fishGrade`; does the grade change price
or buyer acceptance?

## What works

`fishGrade` (animal-enterprises.ts:367) maps pond health to a grade with
`FISH_GRADE_HEALTH_THRESHOLDS`: A at ≥85, B at ≥70, C otherwise. Live callers:

1. `harvestFishPond` (animal-enterprises.ts:1339) stamps the grade on the fish
   lot and prices its book value at `fishProvisionalPrice() × FISH_GRADE_MULTIPLIER[grade]`
   (lines 1350-1354). Immature harvests clamp the grade down (B before half
   growth, C below half, lines 1340-1349).
2. `observe.ts` (line 4522) publishes the pond grade as a settlement-input
   observation.
3. `observe-alerts.ts` (line 1940) raises a grade/deadline alert with the
   multiplier and `manage_fish_pond` as the enabling tool.

`sellFish` (animal-enterprises.ts:1548) reads the persisted lot grade and applies
`FISH_GRADE_MULTIPLIER` to the market quote per lot (lines 1607-1622), then caps
at the lot's book value through `settledLotPriceCents`.

Seed-1 dispatcher probe (three harvested-shape lots injected, sole outlet
`sell_fish`, 100 lb each):

```
fish grade A sale OK {"revenueCents":55000}   // 550 c/lb
fish grade B sale OK {"revenueCents":50000}   // 500 c/lb
fish grade C sale OK {"revenueCents":42500}   // 425 c/lb
```

The grade changes cash by 25% from A to C, so it is a real settlement input, not
a label. Grade C remains saleable at the discount. Buyer acceptance is not
grade-driven: `sell_fish` only refuses dead or unsound lots, so a lower grade
changes the price, never whether the buyer takes the lot.

## What is broken or missing

### F-08 (medium) · The fish harvest work order has two owners and can strand the pond

`harvest_fish_pond` books a proposed harvest work order
(`createFishHarvestWorkOrder`, animal-enterprises.ts:767) and requires an
**active** order at harvest time (lines 1317-1327: `WORK_ORDER_NOT_ACTIVE`
otherwise). The scheduler advances the same order and marks it complete; its
only fish-specific treatment is skipping crop settlement
(src/farmbench/engine/scheduler/index.ts:2671-2680, `isFishHarvest`). Nothing
pauses the order, and nothing in the scheduler mints the fish lot. If the
scheduler completes the order first (a one-acre pond plans one hour of work),
`harvestFishPond` refuses forever and the agent must book a new order.

**Fix:** settle the fish harvest in the scheduler's `isFishHarvest` branch (call
`harvestFishPond` there), or refuse scheduler dispatch for fish-harvest orders
and let the tool own the order lifecycle.

### F-10 (medium) · Pond husbandry requires a hired worker; an owner-only farm cannot do it

`careForFishPond` (animal-enterprises.ts:1472-1480), `aerateFishPond` (571-580)
and `treatFishPond` (633-642) all look for `state.labour.workers` with
`workerAvailable(...)` and return `WORKER_UNAVAILABLE` with `enablingTool: 'hire_worker'`
when none exists. The seed-1 opening farm has `labour seam: absent` (probe), so
all pond care is impossible until the agent hires a hand. This is inconsistent
with apiary chores, which explicitly fall back to a fit owner
(`beeChoreWorkerAvailable`, livestock.md §Apiary).

**Fix:** add the same owner fallback used by bee chores (owner capability +
fatigue gate) before failing with `WORKER_UNAVAILABLE`.

### F-17 (low) · Documentation says grade-C fish are blocked; the code sells them

`lat.md/livestock-systems.md` (line 135) says `fishLotConsumptionBlock` "blocks
grade-C lots". The code does the opposite and says so:
`fishLotConsumptionBlock` (animal-enterprises.ts:1540) delegates to
`lotConsumptionBlock` with `requireTraceability: false`, and `UNSOUND_LOT_GRADES`
(food-safety.ts:530) does not contain `C`; the comment at line 1535 states grade
C is saleable at the published discount. Keep the code, fix the doc (or add a
deliberate refusal if C should be condemned).

### F-18 (low) · `FISH_GRADE_MULTIPLIERS` is a published alias with no caller

`FISH_GRADE_MULTIPLIERS = FISH_GRADE_MULTIPLIER` (animal-enterprises.ts:115) is
re-exported through `public/engine.ts` and `api-manifest.json` but nothing in
`src` reads it. Per the audit rule (a published helper with no caller is a
defect), either delete it or make the plural name the one callers use.

## Evidence

- `src/farmbench/engine/animal-enterprises.ts#fishGrade`,
  `#FISH_GRADE_HEALTH_THRESHOLDS`, `#FISH_GRADE_MULTIPLIER`,
  `#FISH_GRADE_MULTIPLIERS`, `#harvestFishPond`, `#sellFish`,
  `#fishLotConsumptionBlock`, `#careForFishPond`, `#aerateFishPond`,
  `#treatFishPond`
- `src/farmbench/engine/observe.ts` (pond projection line 4522)
- `src/farmbench/engine/observe-alerts.ts` (pond grade alert line 1940)
- `src/farmbench/engine/scheduler/index.ts` (fish harvest skip line 2671)
- `src/farmbench/engine/food-safety.ts#UNSOUND_LOT_GRADES`
- Probes: seed 1, `/tmp/opencode/probe-grade-tiers.ts` (dispatcher `sell_fish`
  on injected harvested-shape lots) and `/tmp/opencode/probe-labour.ts`.

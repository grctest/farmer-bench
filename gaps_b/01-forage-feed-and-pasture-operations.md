# 01 — Forage, feed, and pasture operations

Priority: **high**. This is the largest production gap that is still close to existing code.

## Why this matters

FarmBench has a credible livestock model: rations, TMR components, growth curves, feed
conversion, reserves, grazing rest days, pasture growth, and feed-hazard checks
(`lat.md/livestock-systems.md §Nutrition and growth`, `lat.md/nutrient-herd-detail.md
§Reserves and mortality`). It also has an alfalfa forage-quality model and an early-cut forage
premium (`lat.md/crops.md §Crop quality and rotation memory`,
`lat.md/crop-operations.md §Harvest losses and field history`).

What it does **not** have is the farm-side forage enterprise that produces most of that feed:
mowing, tedding, raking, baling, chopping silage, packing, wrapping, curing, storing, testing,
and feeding out. Today feed largely appears as a purchased input or as abstract reserve. That
skips a large, weather-sensitive, equipment-heavy, delegable part of a livestock farm's year.

For an AI agent this is valuable because it is a chain of dependent decisions:

- cut now or wait for a weather window?
- hay or silage or baleage for this field?
- bale at what moisture, and how many bales per acre?
- wrap or not, and when will the wrap be opened?
- how much feed is actually in the bunker, and what is its quality?
- should I buy hay, stretch the ration, cull animals, or plant an emergency forage?

Those are the kinds of multi-step planning and delegation tasks the benchmark should reward.

## Current coverage and where it stops

| Already implemented | Where | What is missing around it |
|---|---|---|
| Pasture growth, rest days, residual height, stocking density | `lat.md/livestock-systems.md §Housing and grazing` | Pasture renovation, seeding, fertility, weed control, paddock water, full rotation planning |
| Alfalfa quality and forage price factor | `lat.md/crops.md`, `lat.md/crop-operations.md` | Hay/silage harvest operations, moisture targets, rain damage, bale/silage storage losses |
| Rations, TMR components, ration evaluation, ration-switch penalty | `lat.md/livestock-systems.md §Nutrition and growth` | On-farm feed inventory, forage tests, feed budgeting, milling/mixing, shrink |
| Feed and water reserves, coverage days | `lat.md/nutrient-herd-detail.md §Reserves and mortality` | Distinguishing home-grown vs purchased feed, quality-adjusted reserves, emergency forage |
| Cover-crop grazing and termination | `lat.md/crops.md §Intercropping and polyculture` | Haying or ensiling a cover crop, double-crop forage, forage rotation |
| Corn/soybean harvest, drying, storage | `lat.md/crop-operations.md` | Corn silage as an alternative harvest, silage packing and feed-out |
| Manure nutrients | `lat.md/environmental-systems.md §Manure application` | Forage nutrient budgeting and manure timing on hay ground (partly covered by general nutrient tools) |

## Gap inventory

### A. Hay and baleage harvest

- Mowing, conditioning, tedding, raking, baling, and bale handling as schedulable operations.
- Weather-window decisions: rain on a curing windrow causes dry-matter and quality loss;
  humidity and temperature change curing time; a forecast can be wrong.
- Moisture targets by package: small square, large square, round dry hay, baleage.
- Baling at the wrong moisture causes heating, mold, or spontaneous combustion risk.
- Bale count, weight, and yield: number of bales per acre, bale weight, dry-matter yield.
- Bale storage: inside vs outside, tarped vs untarped, on pallets vs ground; storage loss.
- Bale grazing or feeding out; ring/bunk feeding and waste.

### B. Silage and haylage

- Chopping (forage harvester), hauling, packing, covering, and feed-out.
- Kernel processing and chop length for corn silage; wilting for haylage.
- Silage moisture at ensiling, packing density, cover integrity, face management, and spoilage.
- Silo/bunker capacity, feed-out rate, and spoilage after opening.
- Corn silage as a harvest choice on a corn field: lower or different revenue than grain, but a
  feed-cost benefit. This is a real rent-vs-feed tradeoff.
- Silage inoculants and additives as optional purchased inputs.

### C. Forage quality and feed budgeting

- Forage tests: crude protein, ADF/NDF, RFV/RFQ, digestibility, moisture, ash, nitrates, and
  mycotoxins.
- Sampling a lot or a silage face; test turnaround; lab cost.
- Matching tested quality to species and phase rations; blending high- and low-quality forage.
- A feed budget by herd, by month, and by forage type: cover days, deficit/surplus, and the
  buy/sell decision.
- Shrink: storage loss, feed-out loss, refusal, and spoilage.
- Weaning and transition feeding: a ration change that avoids a growth or health slump.
- Emergency options: buy hay, rent pasture, plant an emergency forage, reduce stocking rate,
  cull, or use a byproduct feed.

### D. Pasture and grazing infrastructure

- Pasture renovation: reseeding, frost seeding, interseeding, fertility, and weed control.
- Paddock design: paddock count, lane access, shade, and water location.
- Livestock water: trough capacity, refill rate, freeze protection, and cleanliness. This
  overlaps doc 04.
- Fence and gate condition as a grazing constraint. Infrastructure assets exist
  (`lat.md/land-water.md §Farm utilities`), but the link to daily grazing is thin.
- Rotational grazing plan: a forward-looking plan, not only a rest-day check.
- Stockpiling forage for winter grazing.

### E. Feed acquisition and storage

- Distinguishing home-grown feed from purchased feed in inventory and cost of production.
- Feed storage: bunker, silo, barn, commodity shed, and bag; capacity and spoilage by type.
- Feed milling/grinding and premix/mineral inventory.
- Feed recall or contamination event; link to `feedHazardTrigger` and livestock disease.
- Feed price hedging and forward purchase are partly covered by generic inputs/markets, but not
  as a forage-specific decision.

## Proposed implementation

### State seams

Add optional seams, not core fields:

```text
ForageEnterpriseState            // one optional enterprise on the farm
  fields: ForageFieldRecord[]    // per-field forage crop, cutting schedule, regrowth
  harvests: ForageHarvestLot[]   // bounded, dated, with quality and moisture
  storage: ForageStorageUnit[]   // barn, bunker, silo, bag; capacity, condition, spoilage
  feedBudget: FeedBudgetRecord?  // optional agent-authored or derived budget
  renovation: PastureRenovation[]// bounded pasture improvement records
```

```text
ForageHarvestLot
  id, fieldId, cropId, harvestDay, package, wetKg, dryMatterPct,
  quality: { cpPct, adfPct, ndfPct, rfv, nitratePpm? },
  storageUnitId?, status: curing|stored|feeding|spoiled|sold
```

Use the existing `field.enterpriseUse` pattern (`lat.md/land-water.md §Reconsidered land
enterprises`) if a field is diverted to a long-term forage stand, but do **not** reuse the
annual crop stand for perennial hay without a clear model decision. A forage stand has its own
regrowth and stand-age logic.

### Tick and Night hooks

- A `forage-system` in the canonical tick order after agronomy and before livestock, so a
  cutting can affect the same day's feed inventory.
- Curing advances on the `forage` stream; rain, humidity, and temperature draw from weather.
- Night: storage spoilage, silage face advance, feed-out shrink, and bale-heat risk. Put these
  in a dedicated Night subsystem with a frozen order.
- A new RNG stream `forage` (and `forage.spoilage` if you want a separate draw domain). Do not
  reuse `weather` or `yield`.

### Work-order operations

Extend the work-order operation enum with:

```text
mow_forage, ted_forage, rake_forage, bale_forage, chop_forage,
haul_forage, pack_silage, cover_silage, wrap_bales, feed_forage,
renovate_pasture, seed_pasture
```

The scheduler already handles capacity, fuel, wear, operators, and coverage
(`lat.md/scheduler.md`). Forage operations should consume the same machinery and labor
resources, not a parallel economy. The implementer should reuse `planOperation` /
`planZoneOperation` physics (`lat.md/engine-support.md §Memory and physics`) and work-order
completion handlers in the style of `applyFieldOperationCompletion`
(`lat.md/crops.md §Tillage strategy and field plans`).

### Tools

A small forage group:

- `mow_forage` / `bale_forage` / `chop_forage` — or one `schedule_forage_operation` with an
  explicit operation enum if the tool surface is getting crowded.
- `test_forage` — pay for a lab sample, wait for turnaround, receive noisy results.
- `get_forage_inventory` — bounded view of lots, quality, storage, and cover days.
- `set_feed_budget` / `get_feed_budget` — record intent and compare with actual.
- `feed_forage` — direct feed-out, or let the livestock feed pass draw from inventory.
- `buy_forage` / `sell_forage` — market path; could reuse existing markets/inputs.
- `renovate_pasture` — priced, windowed, multi-day improvement.

Prefer action-table dispatch if one tool carries the verbs, following
`lat.md/tool-plumbing.md §Livestock action tables`.

### Catalog

Add a `forage` catalog with crop/package profiles:

- species and varieties (alfalfa, grass hay, oat hay, corn silage, sorghum-sudan, cereal rye);
- cutting windows and regrowth days;
- target moisture bands by package;
- dry-matter loss curves for rain and late cutting;
- storage-loss rates by storage type;
- forage-test cost, turnaround, and noise;
- silage additive costs and efficacy;
- renovation costs and establishment windows.

Tag uncalibrated numbers as provisional (`lat.md/catalog-domains.md §Registers and realism
data`). Where possible, calibrate against extension budgets or FINBIN-style forage costs rather
than inventing values.

### Observation and alerts

Add to the daily view:

- forage lots nearing spoilage;
- feed cover days below a threshold;
- a weather window suitable for cutting;
- a pasture paddock ready to graze or overdue for rest;
- a forage test result ready;
- a feed-budget variance.

These are exactly the alerts that make the agent act before a crisis. Cap notice volume using
the existing observation rules (`lat.md/tools.md §Observations`).

### Scoring and conduct

- Home-grown forage enters NAV as inventory at a conservative valuation, with the same
  forced-liquidation haircut philosophy used elsewhere. Do not let the agent print value by
  converting grain into silage at an arbitrary internal price.
- Feed cost savings should show up as lower livestock cost, not as a new revenue line.
- Conduct/stewardship can report forage self-sufficiency, feed waste, and pasture condition.
- Add an exploit probe: buy hay, bale it, sell it at a premium; or convert grain to silage and
  mark it up. The exploit suite should prove no risk-free loop
  (`lat.md/validity.md §Exploits, metamorphic, and counterfactual`).

## Suggested first slice

A narrow, shippable slice is better than a full forage economy:

1. Add one forage crop (alfalfa or grass hay) and one package (round dry hay).
2. Add `mow`, `bale`, `test_forage`, `feed_forage`, and storage with spoilage.
3. Add feed inventory and a derived cover-days view.
4. Add a rain-damage and moisture-at-baling effect.
5. Add one persona: "a drought year forces a hay-buying decision" and one: "a wet forecast
   forces a cut-now-or-wait decision".

That slice exercises weather, machinery, labor, inventory, quality, and finance without
reopening the whole livestock model.

## Acceptance criteria

- Standard no-op and scripted runs remain bit-identical when the forage seam is absent.
- A forage enterprise can be enabled from state presence and produces deterministic lots.
- Feed inventory reconciles: produced + bought − fed − sold − spoiled = on hand, within
  integer/rounding tolerances.
- `assertStateInvariants` rejects negative inventory, over-capacity storage, and lots with
  impossible moisture or quality.
- The forage persona has at least one decision with a materially better expected NAV than
  passive behavior, and no risk-free arbitrage.
- Golden hashes are unchanged for runs that do not use the seam.

## References to reuse

- `lat.md/crops.md` — GDD, harvest moisture, quality, rotations, cover crops.
- `lat.md/crop-operations.md` — drying, storage logistics, harvest losses.
- `lat.md/livestock-systems.md` — rations, TMR, growth, reserves.
- `lat.md/machinery-labor.md` — wear, fuel, contractor capacity, inputs.
- `lat.md/scheduler.md` — work orders, capacity, coverage, carry-over.
- `lat.md/finance.md` — ledger, cost of production, obligations.
- `lat.md/state-seams.md` and `lat.md/invariants.md` — how to add a seam safely.

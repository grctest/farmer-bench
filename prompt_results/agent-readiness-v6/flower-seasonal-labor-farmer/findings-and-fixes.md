# Findings and fixes - flower seasonal-labor farmer

Seed `--seed 1`, ruleset `standard`, default opening scenario, 365-day horizon. All source-verified; none runtime-probed. Counts: Medium 2, Low 1.

## F98-01 - Medium: no crew-linked cutting or florist-delivery duty (SL-05 half-resolved)

- Evidence: `src/farmbench/engine/workforce.ts#setStandingDuty` validates `task` with `isCareTask`, and `src/farmbench/engine/care.ts#CARE_TASKS` contains only animal/pond chores (`feed`, `water`, `milking`, `pond`, ...). No cutting or delivery task exists. Delivery windows are a direct-channel concept (`src/farmbench/engine/direct-channels.ts#deliveryWindowStandingDelta`), not a crew duty.
- Impact: a seasonal crew cannot be booked to a florist delivery commitment; a short crew cannot produce a delivery-miss tied to a duty, so the delivery leg is only a standing delta after the fact.
- Fix: add `cut_flowers` and `florist_delivery` care-task kinds (or a separate duty kind) in `care.ts`/`workforce.ts`, materialize them in `advanceStandingDuties`, and bind a missed delivery to the assigned crew with a specific alert.
- Regression scenarios - positive: a missed delivery with an assigned crew raises a duty-linked alert and standing penalty once. Negative: an unassigned delivery keeps the current generic standing delta; no double charge.

## F98-02 - Medium: published 4-person cutting crew is settled to one operator

- Evidence: `src/farmbench/engine/scheduler/capacity.ts#HAND_HARVEST_LABOUR.cut_flowers` declares `crewSize: 4, hoursPerAcre: 12, costCentsPerAcre: 48_000`; `src/farmbench/engine/labor.ts#postFlowerCutLabour` books `flowerCutHoursForAcres` to a single `workerId`, and `applyFlowerHarvestCompletion` passes only `order.operatorId`. No settlement consumer schedules the other three crew members.
- Impact: 12 hours land on one cutter, hitting the daily shift cap and fatigue (cutoff 90) instead of spreading 3 hours over four hands; the crew-size claim is cosmetic.
- Fix: allocate cut hours across the crew in `postFlowerCutLabour` (or create the four scheduler slots from `HAND_HARVEST_LABOUR`), and divide the per-acre hours by the bound headcount.
- Regression scenarios - positive: a 4-hand crew books 3 h each and no single hand exceeds the cap. Negative: a 1-hand crew still books 12 h and is refused if over the cap; total wage cost is unchanged.

## F98-03 - Low: no per-stem or per-bunch labor rate

- Evidence: `HAND_HARVEST_LABOUR` prices per acre (`costCentsPerAcre`), and `postFlowerCutLabour` keys by crop-year-cut; `src/farmbench/engine/flower-contract.ts#FLOWER_STEMS_PER_BUNCH` is used only for mass math.
- Impact: labor cost cannot be attributed per stem/bunch sold, limiting per-unit margin analysis. This is a granularity gap, not a broken loop.
- Fix: add a per-bunch rate derived from stems per bunch and publish it on the cut posting.
- Regression scenarios - positive: a 100-bunch cut reports its per-bunch labor share. Negative: the per-acre total remains the settlement amount.

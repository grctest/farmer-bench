# Stage 06 — Lifecycle timing (right, too early, too late)

## Verdict

**Partially functional.** All seven steps have real public handlers and the
prerequisites are enforced: no harvest without a work order, no restock of a
stocked pond, out-of-season refusals, early harvest low weight/grade, 120-day
growth and published timing bounds. However, the harvest work order can be
auto-completed by the scheduler before `harvest_fish_pond` runs (F-01), and
late harvest has no ongoing feed/maintenance cost (F-14).

## Evidence matrix

| Step | Tool / action & schema | Registration & availability | Handler | Mutation / prerequisite | Scheduler / Night | Observation | Ledger / NAV | Evidence |
|---|---|---|---|---|---|---|---|---|
| 1. Build | `build_fish_pond` `acres`, `field_id` | order 149, livestock, M/A/E | `buildFishPond` | Needs owned free whole field; adds pond + structure | — | status/preview | equipment/cash, NAV structure | source-verified |
| 2. Stock | `stock_fish_pond` `pondId`, `fingerlings` | order 150, livestock, M/A/E | `stockFishPond` | Requires empty pond, in-season, cap, cash; 300¢/fish | — | status | livestock/cash | source-verified |
| 3. Grow | Night tick (no direct advance tool; preview only) | `advance_aquaculture_night` read-only preview at order 152.7 | `advanceAquacultureNight` | Growth only on Night when health ≥50; mortality each Night | `createAquacultureSystem` in standard systems and canonical order | status/observation, notices | mortality losses | source-verified |
| 4. Book harvest | `create_fish_harvest_work_order` `pondId` | order 149.5, livestock, M/A/E | `createFishHarvestWorkOrder` | Creates proposed `harvest` order on pond field (`cropId:'fish'`); no stocked/ready check | Scheduler advances once activated | returns `QUEUED` + `workOrderId` + `activate_work_order` | — | source-verified |
| 4b. Activate | `activate_work_order` (`workOrderId`, `machineId`, `operatorId`) | scheduler, M/A/E | `activateOperationWorkOrder` | Requires an owned harvest-capable machine/operator and capability gate; fish in `SPECIALTY_HAND_HARVEST_CROPS` | Scheduler will progress/complete active order | — | fuel/wear | source-verified |
| 5. Harvest | `harvest_fish_pond` `pondId`, `work_order_id` | order 151, livestock, M/A/E | `harvestFishPond` | Requires `status==='active'` harvest order for the pond field (F-01) | Scheduler can complete it first | lot in inventory; `POND_HARVEST_READY` | no ledger post at harvest | source-verified |
| 6. Sell | `sell_fish` `quantityLb` | order 152, markets, M/A/E | `sellFish` | Consumes fish lots; grade multiplier; no season gate | — | `fishOutletRefusalAlerts` | cash/livestock_sales | source-verified |
| 7. Care | `manage_fish_pond` action `care` (default), `pondId`, `ration` | order 152.6, livestock, M/A/E | `careForFishPond` | Once per pond-day; 500¢ (plan); health +10; sets ration | Night reads care recency/ration | `POND_CARE` notice; `POND_CARE_DUE` | feed/cash | source-verified |
| Early harvest | `harvest_fish_pond` | — | growthFactor = growthDays/120, grade C if <60 days and B if <120 | month | — | status shows daysRemaining | lower lb and grade | source-verified |
| Too late | — | — | 0.005+/day mortality continues; `daysPastMaturity` published; no feed cost | Night | — | `lateHarvestMortalityEstimatePct` | — | source-verified |
| Timing published | `get_fish_pond_status`, observation | `*` | `fishPondStatus` | returns `growthTargetDays`, `seasonStartDay`, `seasonEndDay`, `daysRemaining`, `harvestReady`, `inSeason` | — | observation `ponds[]` | — | source-verified |

## Trace of the intended chain

1. `build_fish_pond` → `stock_fish_pond` (in season, exact whole-field acres,
   within 500/acre, 300¢/fingerling).
2. `advanceAquacultureNight` runs on every Night (canonical order after apiary):
   growth advances by 1/1.25/0.5 growth days based on ration while health ≥50;
   mortality removes integer fish and charges disposal; health/oxygen/disease
   update.
3. At maturity (`growthDays >= 120`), `get_fish_pond_status` reports
   `harvestReady: true`. The agent calls `create_fish_harvest_work_order` to
   get a `proposed` order, then `activate_work_order` to bind a machine and
   operator. The fish harvest order passes the capability gate because
   `SPECIALTY_HAND_HARVEST_CROPS` maps `fish` to a harvest-capable catalog
   implement (the starting fleet owns a combine and headers), so no scoped
   fish header is required.
4. `harvest_fish_pond` requires an **active** harvest order for the pond field.
   It is NOT enough to have a completed order; see F-01.
5. `harvestFishPond` produces an integer-lb `fish` inventory lot with persisted
   `grade`, `valueCents` and `sourcePondId`, marks the order complete and
   clears the grow-out fields for a second cycle.
6. `sell_fish` sells integer pounds; `manage_fish_pond care` charges 500¢,
   restores +10 health capped at 100, and buffers mortality for three days.

## Gaps

- **F-01 (High)** — scheduler auto-completion makes the activate→harvest step
  phase-sensitive; a completed fish harvest order cannot be used by
  `harvestFishPond`.
- **F-14** — late harvest has mortality but no continuing feed/maintenance
  cost.
- `createFishHarvestWorkOrder` does not validate stocked/ready/season; it can
  book an order for a pond that cannot yet be harvested, though the later
  handler refuses with the specific code.
- A failed/queued work order (`phase_capacity`) leaves `harvest_fish_pond`
  waiting; the agent must re-activate. The enabling path is published.
- No caller-supplied harvest weight/grade/health is read by any handler.

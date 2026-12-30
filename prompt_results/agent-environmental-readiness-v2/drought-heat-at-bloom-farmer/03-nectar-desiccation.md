# 03 — Nectar desiccation

## Scope

Drought zeroing of nectar/forage; does a dry regime cut honey gain to near
zero?

## What works

- **An active drought event does zero nectar.** In the apiary tick
  (`createApiarySystem`, `src/farmbench/engine/bees.ts:1153`), the shared
  authority sets `droughtSeverity = droughtSeverityForState(state)`
  (`bees.ts:1216`), the day's flight factor is
  `settlementForageIndex({..., droughtSeverity})` (`bees.ts:1387`), and
  `droughtDesiccationFactor(severity)` multiplies the forage gate
  (`src/farmbench/engine/apiary-quality.ts:157,485`).
  - `droughtDesiccationFactor`: 0.3 → 0.625, 0.6 → 0.25, 0.8 → 0, 1 → 0.
  - Seed-1 runtime replay with `armCatalogEvent(drought, day 100)`:
    honey gain was **0 kg** for all 28 ticks of the event; over the same
    13-day window the drought run held 1.05 kg vs 1.94 kg in the control
    (the control gained ~0.17–0.18 kg/day).
  - Evidence: runtime-probed, settlement path.
- **The dearth counter fires.** `forageDearth = inNectarSeason &&
  (droughtSeverity >= DROUGHT_DEARTH_SEVERITY || bloomMultiplier <=
  FORAGE_DEARTH_FLOOR)` (`bees.ts:1379`) with `DROUGHT_DEARTH_SEVERITY = 0.6`
  (`bees.ts:101`). The runtime replay recorded `forageDearthTicks` climbing
  4 per day to 28.
- **Drought is scoped as a shared authority.** `droughtActiveForState` and
  `droughtSeverityForState` (`events.ts:471`, `water-rights.ts:393`) are the
  same pair the water, agronomy and readout paths use; the old “local ladder”
  caveat is no longer present in `bees.ts`.
- **Drought severity reaches the contract settlement** through the same
  `settlementForageIndex` (see [05-pollination-contracts.md](05-pollination-contracts.md)).

## What is broken or missing for an AI agent

1. **The apiary readout lies during drought.** `apiaryObservationProjection`
   (`src/farmbench/engine/apiary-quality.ts:1407`) and
   `projectApiaryBlocks` (`src/farmbench/engine/observe-views.ts:6797`) call
   `settlementForageIndex({ ..., droughtSeverity })` **without**
   `droughtActive: true`. `settlementForageIndex` only applies the drought
   factor when `input.droughtActive === true` (`apiary-quality.ts:561`), so the
   published `forageIndex` ignores drought while the sibling `forageGates`
   (which receives `droughtSeverity` directly) shows `drought: 0`.
   - Runtime probe (seed 1, day 100, active high-severity drought):
     `get_apiary_quality` returned `droughtSeverity: 1`, `forageIndex: 1`;
     observation `forageGates.drought: 0`, `forageIndex: 1`.
   - An agent reading `forageIndex` sees a perfect nectar day while honey gain
     is actually zero.
2. **`manage_bees action=forage_report` ignores drought entirely.**
   `manageBeesForage` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:1587`)
   calls `forageIndex({...weather, blooming, smokeIndex})` with no
   `droughtSeverity`. Its published number cannot warn about desiccation.
3. **The dearth health penalty never fires for a standard drought event.**
   `FORAGE_DEARTH_GRACE_TICKS` is 28 (`src/farmbench/engine/apiary-gates.ts`)
   and the drought catalog duration is 28 ticks; the debit condition is
   `forageDearthTicks > FORAGE_DEARTH_GRACE_TICKS`. A full high-severity
   drought ends exactly on the boundary, so the colony takes **no** health or
   population hit (runtime probe: health 99.5 during and after the event).
   Honey loss is the only consequence.
4. **A single drought event is not enough to starve a colony.** Because honey
   goes to zero only during the event and the event lasts 7 days, the annual
   honey impact is small (~0.42 kg in the 240-day probe, -4.4 %), and the
   agent's `feed` action has no effect on nectar flow — only winter reserve.
5. **Weather-driven flight can mask the drought.** The dry climate regime
   reduces rain days, and `forageIndex`'s rain gate rewards zero rain; see
   [02-regime-application.md](02-regime-application.md).

## How to fix it

- In `apiaryObservationProjection` (`apiary-quality.ts:1407`) and
  `projectApiaryBlocks` (`observe-views.ts:6797`), pass
  `...(input.droughtActive === true ? { droughtActive: true, droughtSeverity: input.droughtSeverity ?? 0 } : {})`
  or add `droughtActive` to `settlementForageIndex`'s call.
- In `manageBeesForage`, read `droughtActiveForState` /
  `droughtSeverityForState` and pass them into `forageIndex`.
- Lower `FORAGE_DEARTH_GRACE_TICKS` below 28 (e.g. 12) or make the debit fire
  when `forageDearthTicks >= FORAGE_DEARTH_GRACE_TICKS`.
- Add a drought-dearth alert (see [01-orientation.md](01-orientation.md)) that
  names `droughtSeverity`, expected honey loss and the enabling tool.
- Add the apiary to the drought event's `affected_systems` in
  `src/farmbench/catalog/data/events/events.json` (currently
  `["agronomy","livestock"]` only).

## References

- `lat.md/weather.md` — climate regimes and weather gates
- `lat.md/events-markets.md` — drought event catalog and lifecycle
- `lat.md/livestock.md` — Apiary forage, dearth and winter ration
- `lat.md/environmental-systems.md` — readiness integration
- Source: `bees.ts`, `apiary-quality.ts`, `apiary-gates.ts`,
  `observe-views.ts`, `water-rights.ts`, `events.ts`

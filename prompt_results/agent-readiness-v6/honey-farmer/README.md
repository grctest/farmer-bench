# Prompt: The honey farmer (apiary only)

Source audit of `prompts/scenario-prompts/06-honey-farmer.md`, re-derived against the current tree
on 2026-12-28. Runtime behaviour was not re-probed.

## Verdict

**Partially functional**

- **Technical support**: the core apiary loop (orientation, establishment, colony care, Evening
  harvest, honey sale through `sell_product`) is exposed, reachable, executed and settled by current
  source, with balanced postings and live tick/observation/NAV integration. Three High defects are
  open: pollination fee revenue is unreachable on the public surface while offers advertise it
  (`HNY-07`); the exported `manage_bees` schema omits handler arguments (notably `site`,
  `quantityKg`, `quantityL` — `HNY-08`); and the honey oversupply discount is never applied on the
  primary sale outlet while the buyer cap is per call (`HNY-09`). Medium/Low defects (moisture
  persistence, hidden max colonies, cross-lot grade pricing, caller price alias, etc.) are listed in
  [findings-and-fixes.md](findings-and-fixes.md).
- **Economic result**: **not demonstrated / not verifiable**. No fixed-seed apiary-only run exists
  and the only apiary driver (`apiary_season_loop`) only inspects. Source-derived bounds show
  establishment (750,000 c at 30 colonies) against a 55–75 lb/hive calibrated honey band and
  feed/water/treatment/labour costs are close enough that neither profitability nor loss can be
  claimed without a probe (`HNY-01`).
- **Runtime**: not re-probed. No fixed-seed public-dispatcher probe was run because operator
  authorization was not supplied; source-derived claims do not establish dispatcher success.

## Fixed frame used for reasoning

| Parameter | Value | Note |
|---|---|---|
| Seed | not executed | static audit; no probe |
| Ruleset | `realism_v1` (single mode) | `resolveRunConfig` stamps it for every difficulty |
| Difficulty | `standard` | starting cash 10,000,000 c |
| Opening scenario | `buildStartingState` | 1 field F-001 (40 ac, no crop stand), `apiary: []` |
| Horizon | 365 days (4 phases/day, 1,460 ticks) | year boundary = day 365 Night |
| Persona | apiary only | no herd/crop-sale/poultry/greenhouse |

## Evidence classes

- `source-verified` — read from current `src/` (and docs for intent) on 2026-12-28.
- `committed-artifact` — checked-in catalog JSON / code constants.
- `runtime-probed` — **none in this pass**.
- `historical` — prior audit notes used only as leads; every status re-derived from source.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| HNY-01 | High | open | No fixed-seed apiary-only margin; the only apiary driver only inspects |
| HNY-02 | — | resolved | `extraction` is read-only (`mintsLot:false`); `harvest` is the Evening state change |
| HNY-03 | — | resolved | grade/standing/storage/extraction/forage alias routing works |
| HNY-04 | — | partial | `choreCapacityBound` published; `maxColonies` still error-only (HNY-11) |
| HNY-05 | — | resolved | `inspect_contracts` returns `settlementKind` |
| HNY-06 | — | resolved | `storage` reads persisted state and echoes caller keys |
| HNY-07 | High | open | Pollination offers advertise a fee that can never be paid; acceptance locks harvest for $0 |
| HNY-08 | High | open | Provider `manage_bees` schema omits `site`, `quantityKg`, `quantityL`, `distanceKm`, `force`, `smokeIndex`, `actionId` |
| HNY-09 | High | open | Oversupply discount unused on `sell_product`; buyer cap is per call |
| HNY-10 | Medium | open | Tick honey moisture/purity not persisted; harvest grades from defaults |
| HNY-11 | Medium | open | `maxColonies` not published in `get_apiary_quality`/observation |
| HNY-12 | Medium | open | Honey sale prices from worst grade across all lots + hive state; `lotId` ignored |
| HNY-13 | Low | open | `priceCentsPerLb` silently ignored; `idempotencyKey` rejected at validation |
| HNY-14 | Low | open | `forage` action trusts caller weather/geography overrides |
| HNY-15 | Low | open | Observation bloom booleans use the calendar vs seam-field settlement |
| HNY-16 | Low | open | Storage capacity gate is per harvest, not cumulative |
| HNY-17 | Low | open | Harvest Evening requirement not advertised in the tool description |
| HNY-18 | Low | open | Deprecated `sell_honey`/`sell`/`trade` actions only redirect via VALIDATION_ERROR |

## Report contents

- [verification.md](verification.md) — method, fixed frame, anchors, schema introspection, bounds
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regressions
- [01-orientation.md](01-orientation.md) — discovery and state readouts
- [02-establishment.md](02-establishment.md) — establish, siting, move planning and bloom seams
- [03-colony-management.md](03-colony-management.md) — feed/water/treat/requeen/split/reposition
- [04-pollination.md](04-pollination.md) — offers, contracts, delivery and settlement
- [05-harvest.md](05-harvest.md) — Evening harvest, capacity, labour, grade and holds
- [06-sale-and-profit.md](06-sale-and-profit.md) — honey sale, buyer gates, ledger/NAV and economics

## Method notes

- Every stage document carries an evidence matrix tying the public tool/action and schema,
  availability predicate, handler, engine mutation, scheduler/Night caller, persisted state and
  invariant, observation/alert, ledger/NAV settlement, exact source symbol and evidence class.
- `prior/` and `probes/` were not present and were not created or touched.
- No `src/`, test, catalog, config or `lat.md/` file was modified.


# Prompt: The honey farmer (apiary only)

Source audit of `prompts/scenario-prompts/06-honey-farmer.md`, re-derived against the current tree
on 2026-12-28 and remediated on 2026-12-31. Runtime behaviour was re-probed for the remediated
paths (see [verification.md](verification.md)).

## Verdict

**Functional (post-remediation)**

- **Technical support**: the apiary loop is complete end-to-end on the current tree: orientation,
  establishment, colony care, Evening harvest, storage, grading, pollination contracts (both the
  farm-field internal service and the paid field-less rent-out path), honey sale through
  `sell_product`, and the ledger/NAV/observation integration. Every previously open defect is now
  implemented and covered by a regression (see the Implementation status section of
  [findings-and-fixes.md](findings-and-fixes.md)).
- **Economic result**: a fixed-seed, apiary-only reference driver now exists
  (`apiary_season_loop` / `scripts/apiary-reference.ts`) and records a reproducible margin band.
  The committed baseline artifact is a 120-day fixed-seed horizon because full 365-day runs exceed
  the verification command budget in this container; the driver accepts any horizon up to a full
  year.
- **Runtime**: the remediated tool surface and the apiary reference driver were exercised through
  the public dispatcher in targeted probes; see [verification.md](verification.md) for the exact
  commands and outcomes.

## Fixed frame used for reasoning

| Parameter | Value | Note |
|---|---|---|
| Seed | 1 (fixed-seed driver probes) | `apiary_season_loop` / `scripts/apiary-reference.ts` |
| Ruleset | `realism_v1` (single mode) | `resolveRunConfig` stamps it for every difficulty |
| Difficulty | `standard` | starting cash 10,000,000 c |
| Opening scenario | `buildStartingState` | 1 field F-001 (40 ac, no crop stand), `apiary: []` |
| Horizon | 365 days (4 phases/day, 1,460 ticks) | year boundary = day 365 Night |
| Persona | apiary only | no herd/crop-sale/poultry/greenhouse |

## Evidence classes

- `source-verified` — read from current `src/` (and docs for intent) on 2026-12-28.
- `committed-artifact` — checked-in catalog JSON / code constants.
- `runtime-probed` — targeted dispatcher/test probes run during the 2026-12-31 remediation.
- `historical` — prior audit notes used only as leads; every status re-derived from source.

## Findings at a glance (post-remediation)

| ID | Severity | Status | Summary |
|---|---|---|---|
| HNY-01 | High | implemented | Fixed-seed apiary-only driver (`apiary_season_loop`) and reference baseline script |
| HNY-02 | — | resolved | `extraction` is read-only (`mintsLot:false`); `harvest` is the Evening state change |
| HNY-03 | — | resolved | grade/standing/storage/extraction/forage alias routing works |
| HNY-04 | — | resolved | `choreCapacityBound` and `maxColonies` published |
| HNY-05 | — | resolved | `inspect_contracts` returns `settlementKind` |
| HNY-06 | — | resolved | `storage` reads persisted state and echoes caller keys |
| HNY-07 | High | implemented | Farm-field offers publish their internal-service zero fee; field-less offers pay out |
| HNY-08 | High | implemented | `manage_bees` provider schema admits `site`, `quantityKg`, `quantityL`, `distanceKm`, `force`, `smokeIndex`, `actionId`, `idempotencyKey` |
| HNY-09 | High | implemented | Oversupply discount enforced on `sell_product`; buyer channel cap is per crop year |
| HNY-10 | Medium | implemented | Measured moisture/purity persists per tick and clears when the supers empty |
| HNY-11 | Medium | implemented | `maxColonies` published in `get_apiary_quality`/observation |
| HNY-12 | Medium | implemented | Honey prices from the consumed lot; `lotId` honoured |
| HNY-13 | Low | implemented | `priceCentsPerLb` rejected as a caller price; `idempotencyKey` accepted |
| HNY-14 | Low | implemented | `forage` geography derived from the seam; caller overrides echoed |
| HNY-15 | Low | resolved | Observation bloom uses the seam field settlement |
| HNY-16 | Low | implemented | Storage capacity is cumulative across extracted inventory |
| HNY-17 | Low | implemented | Harvest Evening requirement advertised in the tool description |
| HNY-18 | Low | implemented | Deprecated sale aliases return the registered `USE_MARKET_TOOL` redirect |

## Pre-remediation snapshot (2026-12-28 audit)

The original audit findings, preserved for provenance:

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
- The 2026-12-28 audit modified nothing. The 2026-12-31 remediation pass implemented the findings
  in `src/`, `scripts/`, `tests/`, `docs/reference/` and `lat.md/livestock.md`; the stage document
  evidence matrices describe the original audit state and are preserved for provenance.
- The original audit tables above are retained under "Pre-remediation snapshot" — the current-state
  verdicts are the "Findings at a glance (post-remediation)" table.


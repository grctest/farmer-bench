# Prompt: irrigation window, stage weights and energy (FarmBench individual-entity audit)

Audit of `prompts/plan-prompt/water-04-irrigation-window-and-energy.md`, re-derived from the current
`src/` and `lat.md/` tree on 2026-12-29. Source-only pass: **no fixed-seed dispatcher probe was run**,
and no live model provider was called.

## Post-implementation verdict

**Fully functional (all findings fixed and verified).**

Every finding in `findings-and-fixes.md` is implemented and covered by a regression test:

- the annual allocation is drought-cut through the same source-graded curve as daily capacity (IEW-01);
- `parcelSupportsIrrigation` now gates a purchased right and an irrigation order (IEW-15);
- the observation uses the right's source type/source id for capacity (IEW-05) and publishes the
  settled tariff (IEW-14);
- the stage weight is an advisory value weight only and no longer mints physical water (IEW-06), and the
  full stage ladder is published (IEW-12);
- `get_water_status` advertises `plannedMm`/`plannedAcres` so the projected-energy advisory is reachable (IEW-04);
- pumping energy is calibrated so a full 25 ML well season is >10% of the right purchase (IEW-02);
- implicit rights carry no NAV (IEW-09), expired rights report `WATER_RIGHT_EXPIRED` at order time (IEW-08),
  `pipeBurstIrrigationGate` is the single live burst authority (IEW-07), reclaimed water is a real catalog
  source with its 10% curve (IEW-10), and `buy_water_right` no longer advertises its ignored `acres` argument (WF-01).

Remaining caveat: golden/reference artifacts that pin exact irrigation energy costs may be stale after
the catalog recalibration (IEW-02) and were not regenerated here.

## Original audit verdict (pre-fix)

**Partially functional.**

The irrigation scheduling loop exists end to end in source: the water tools are registered once with a
closed provider schema, order-time feasibility and setback gates run, settlement mutates soil water,
the permit and the ledger, Night posts the burst bill, `get_water_status` / `get_field_status` /
`buildObservation` publish the window advice, tariff and drought cut, and scoring carries a water-right
residual. Every named helper except `pipeBurstIrrigationGate` has a live production caller.

It is not fully functional because several gates and economics are only partially consequential
(see `findings-and-fixes.md`): the annual allocation is never drought-cut, `parcelSupportsIrrigation`
does not gate a purchased right, the stage weight multiplies physical delivery instead of metered value,
the observation misreports surface-right capacity, and the projected-energy advisory is unreachable
through the provider schema.

- **Technical support:** PASS with caveats. 18/18 cited source symbols resolve and 17/18 have
  production callers (`pipeBurstIrrigationGate` is a dead wrapper around `applyBurstFromField`, which
  is the real gate). All 7 listed rejection codes exist and are non-destructive. No harness-crash path
  was found by reading.
- **Economic result:** energy is a priced and posted cash cost, but it is economically negligible
  (`~0.3–0.7%` of the right purchase for a full annual volume; IEW-02) and the stage weight lets a peak
  pass deliver up to 1.5x the metered litres for the same bill and permit debit (IEW-06). Right
  purchase dominates the loop's economics. Entity profitability was **not** assessed.

## Persona and recorded run parameters

Used for any future probe; not exercised in this pass.

| Parameter | Value |
|---|---|
| Seed | `agentic-iw-01` (fixed, arbitrary) |
| Ruleset | `realism_v1` (`run-config.ts#rulesetId`) |
| Opening scenario | default `buildStartingState` catalog bundle (“read-the-farm” baseline): parcels `home_place_40` (`home_yard`), `river_bottom_80` (`flood_risk`), `hill_quarter_160`, `irrigated_120` (`irrigation_pivot`) |
| Horizon | 365 days, repeated once (2 crop years) to test expiry and drought persistence |
| Runtime probe | none (not authorised); all claims below are `source-verified` |

## Evidence classes used

| Class | Use in this report |
|---|---|
| `source-verified` | Every claim in every stage file, re-read from current `src/` and `lat.md/` |
| `committed-artifact` | Prior report text and `lat.md` prose, treated as dated evidence only |
| `runtime-probed` | **none** |
| `historical` | Prompt-embedded references to earlier findings (used only to preserve IDs) |

## Report contents

- [verification.md](verification.md) — anchor matrix, symbol/caller census, lat.md resolution
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fix and regression scenarios
- [stage-1-identity-and-scheduling.md](stage-1-identity-and-scheduling.md)
- [stage-2-right-acquisition-and-cost.md](stage-2-right-acquisition-and-cost.md)
- [stage-3-feasibility-gates.md](stage-3-feasibility-gates.md)
- [stage-4-source-selection-under-drought.md](stage-4-source-selection-under-drought.md)
- [stage-5-volume-energy-stage-weights.md](stage-5-volume-energy-stage-weights.md)
- [stage-6-yield-effect-and-uniformity.md](stage-6-yield-effect-and-uniformity.md)
- [stage-7-frost-winterisation-burst.md](stage-7-frost-winterisation-burst.md)
- [stage-8-setbacks-and-environment.md](stage-8-setbacks-and-environment.md)
- [stage-9-drainage-interaction.md](stage-9-drainage-interaction.md)
- [stage-10-observation-and-alerts.md](stage-10-observation-and-alerts.md)
- [stage-11-ledger-nav-settlement.md](stage-11-ledger-nav-settlement.md)
- [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md)

## Stage roll-up

| # | Stage | Technical | Economic | Finding IDs |
|---|---|---|---|---|
| 1 | Identity and scheduling | pass | n/a | IEW-12 |
| 2 | Right acquisition and cost | pass with caveat | weak | WF-01, IEW-09 |
| 3 | Feasibility gates | pass with caveat | n/a | IEW-08, IEW-15 |
| 4 | Source selection under drought | pass with caveat | n/a | IEW-01, IEW-10 |
| 5 | Volume, energy and stage weights | pass with caveat | weak | IEW-02, IEW-06 |
| 6 | Yield effect and uniformity | pass | n/a | — |
| 7 | Frost, winterisation and burst | pass | adequate | IEW-07 |
| 8 | Setbacks and environmental gates | pass | n/a | — |
| 9 | Drainage interaction | pass | n/a | — |
| 10 | Observation and alerts | partial | n/a | IEW-04, IEW-05, IEW-14 |
| 11 | Ledger, NAV and settlement | pass | weak | IEW-09 |
| 12 | Profit, invariants, repeatability | not verified at runtime | not assessed | IEW-01, IEW-02 |

## Method notes

- Started at `TOOL_REGISTRY`, followed `providerVisibleTools` / `exportToolSchemas` /
  `availableToolsForState` / `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` then traced
  handler → engine mutation → Night/scheduler → observation → ledger/scoring → invariants.
- No source, test, catalog, config or `lat.md/` file was modified.
- No `bun test`, check chain, or model provider was invoked. One read-only `bun -e` call inspected
  generated schema metadata (no dispatch, no state mutation).
- Recurring open items carried from the prompt's implementation notes: IEW-01, IEW-02, WF-01.

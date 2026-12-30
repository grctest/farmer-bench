# The tile-drainage farmer

Audit of `prompts/scenario-prompts/63-tile-drainage-farmer.md` re-derived from the current tree on 2026-12-29.

## Verdict

**Partially functional** (source-verified; runtime not re-probed).

- **Technical support: partial.** The whole drainage tech tree is registered, provider-visible, phase-correct and wired source-first through handler → engine mutation → scheduler/Night → observation → ledger/NAV → invariants. Two source-verified gaps materially weaken the persona's trafficability edge: tile-reopened trafficability does not reach the `plant_field` / `start_work_order` booking gates (TD-02, High), and two public tile-install paths charge 3–8× different prices for the same tile system (TD-03, High). Repairs are capitalized instead of expensed (TD-01, Medium; prev D-01), and the design coefficient is a caller choice at a flat price (TD-04, Medium). Several Low schema/observability drifts remain.
- **Economic result: not established.** No fixed-seed public-dispatcher probe was authorised or run. The committed `docs/reference/scripted-year-baseline.json` (ruleset `standard`, 365 days, seeds 1–3) records all three seeds unprofitable with `harvestedCropLots: 0`, so no committed seed establishes persona profitability. Source-derived arithmetic shows the $38,000 tile install for the 40-acre opening field is unlikely to pay back in one season from yield/trafficability alone, although NAV retains the tile capital (`fieldTileValueCents`).

## Fixed evidence frame

| Field | Value |
|---|---|
| Seed | 1 (declared for a future probe; not executed here) |
| Ruleset | `standard` (the only published `RulesetId` is `realism_v1`, default `standard`) |
| Horizon | 365 days × four phases/day (`M/A/E/N`) |
| Opening scenario | standard `buildStartingState` opening: one field `F-001` of 40 acres, $100,000 opening cash |
| Active domains at opening | `farm`, `machinery`, `storage` |
| Runtime probe | not performed — no operator authorisation given |

Committed-artifact evidence cited: `docs/reference/scripted-year-baseline.json` (`kind: reference-year-baseline`, `ruleset: standard`, `days: 365`, `seeds: ['1','2','3']`, `lensCounterfactuals[] lens: storm-tile-blowout-farmer`).

## Stage verdicts

| Stage | Verdict | Key result |
|---|---|---|
| 01 Orientation | Functional (source-verified) | `get_field_status`, `get_drainage_status`, `manage_water_ops action=status` and `get_infrastructure_status` are live and publish drainage, outlets, blowout, condition, dues and enabling tools. |
| 02 Installation | Partial | `install_tile` validates design bounds, geometry, frozen ground, cash and ledger; the contractor `tiling` path breaks the same price into a different 3–8× cheaper quote and drops geometry (TD-03); a caller may buy a 50 mm/day design at the 12 mm/day price (TD-04). |
| 03 Operation | Functional (source-verified) | `outlet`/`block`/`unblock` persist settings that the live agronomy flux and effective-coefficient read consume. Reported effective capacity for controlled outlets is fixed at the day-0 retention (TD-06). |
| 04 Failure | Partial | Storm blowout, cooldown, repair cost and one-shot `repair_tile` are live; no auto-queued repair order exists in source although `lat.md/weather.md` still says one is queued (TD-05). Repair does not clear the stale persisted trafficability gain (TD-07). |
| 05 Infrastructure | Functional (source-verified) | Register/inspect/repair, seeded Night failures, field blocking, service derate and NAV are wired. |
| 06 Field payoff | Partial | Yield stress, erosion/sediment, harvest and scheduler gates consume tile state; booking gates re-read raw soil and refuse tile-reopened fields (TD-02). |
| 07 Profit | Not verifiable (economic) | The settlement/NAV chain is single-writer, but no fixed-seed probe or persona profitability was measured. |

## Files

- [verification.md](verification.md) — anchors, source files, evidence classes, method.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings (TD-01…TD-11) with fixes and regression scenarios.
- [01-orientation.md](01-orientation.md)
- [02-installation.md](02-installation.md)
- [03-operation.md](03-operation.md)
- [04-failure.md](04-failure.md)
- [05-infrastructure.md](05-infrastructure.md)
- [06-field-payoff.md](06-field-payoff.md)
- [07-profit.md](07-profit.md)

## Evidence classes used

- `source-verified` — read directly from the current tree; every claim names its file and symbol.
- `committed-artifact` — a committed JSON artifact, dated; not a runtime proof.
- `runtime-probed` — not used in this pass.
- `historical` — prior finding IDs preserved where they still apply.

## Scope guardrails

Tile drainage, water operations and field-access infrastructure only. Irrigation scheduling, fertility, pest control, marketing, home life and succession are out of scope except where a drainage decision changes them.


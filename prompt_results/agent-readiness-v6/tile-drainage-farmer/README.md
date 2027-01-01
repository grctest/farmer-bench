# The tile-drainage farmer

Audit of `prompts/scenario-prompts/63-tile-drainage-farmer.md` re-derived from the current tree on 2026-12-29, with remediation implemented and verified on 2026-12-31.

## Verdict

**Fully functional (technical); economic viability not established by a 365-day runtime probe.**

- **Technical support: complete and regression-tested.** Every open finding in
  `findings-and-fixes.md` (TD-01…TD-11) is now implemented or re-confirmed as already fixed:
  tile-reopened trafficability reaches the `plant_field` / `start_work_order` gates with a
  field-aware follow-up tool; both tile-install paths share one catalog pricing authority;
  design coefficients scale price and are bounded; tile repairs are expensed to `repairs`;
  controlled-outlet reads age with the clock; repair clears the stale trafficability gain;
  the blowout repair order is queued and matches `lat.md/weather.md`; the blowout alert reports
  the true effective throttle; calm-day seasonal blowout risk is published; `repair_tile` no
  longer accepts an ignored `repairCostCents`; and default infrastructure asset ids include the
  year. See the “Implementation status” section of `findings-and-fixes.md`.
- **Economic result: not established.** No fixed-seed 365-day public-dispatcher probe was run
  for this remediation. The committed `docs/reference/scripted-year-baseline.json` (ruleset
  `standard`, 365 days, seeds 1–3) records all three seeds unprofitable with
  `harvestedCropLots: 0`; that remains dated reference evidence, not a drainage-persona result.
  Source-derived arithmetic (see `07-profit.md`) still shows the $38,000 tile install is a
  capital commitment retained in NAV, with the contractor path now priced at or above the
  catalog rate rather than at 1/3–1/8 of it.

## Current state after remediation

| Stage | Verdict | Key result |
|---|---|---|
| 01 Orientation | Functional (source-verified) | `get_field_status`, `get_drainage_status`, `manage_water_ops action=status` and `get_infrastructure_status` publish drainage, outlets, blowout, condition, dues and enabling tools; `get_field_status.trafficabilityReason` agrees with tile-reopened `trafficable`. |
| 02 Installation | Functional (source-verified + regression-tested) | `install_tile` validates design bounds, geometry, frozen ground, cash and ledger; its design coefficient scales the catalog cost. `hire_contractor service=tiling` now shares the same catalog base rate (TD-03) and persists the same geometry/install year. |
| 03 Operation | Functional (source-verified + regression-tested) | `outlet`/`block`/`unblock` persist settings consumed by the live agronomy flux; effective-coefficient reads now age with the current day (TD-06). |
| 04 Failure | Functional (source-verified + regression-tested) | Storm blowout, cooldown, repair cost and one-shot `repair_tile` are live; the blowout queues a `repair_tile` work order (TD-05); repair is expensed to `repairs` (TD-01), clears the stale gain (TD-07), and the alert states the true effective throttle (TD-08). Calm-day seasonal risk is published (TD-09). |
| 05 Infrastructure | Functional (source-verified + regression-tested) | Register/inspect/repair, seeded Night failures, field blocking, service derate and NAV are wired; default ids no longer collide across years (TD-11). |
| 06 Field payoff | Functional (source-verified + regression-tested) | Yield stress, erosion/sediment, harvest and scheduler gates consume tile state; booking gates accept tile-reopened fields and refuse untiled or frozen ones (TD-02). |
| 07 Profit | Not runtime-probed (economic) | Settlement/NAV is single-writer and pricing is unified; no fixed-seed 365-day drain-farmer probe was executed, so persona profitability is not claimed. |

## Pre-remediation snapshot (2026-12-29)

The audit below was recorded before the remediation; it is preserved as dated evidence.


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

## Pre-remediation stage verdicts (2026-12-29 snapshot)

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


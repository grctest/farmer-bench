# Consequence audit - loaders and attachments

Source-first audit of wrong attachment, misuse, overload, structural failure, fuel/service neglect and unsafe skid-loader operation, including construct-operation defects in ditches, culverts, lanes, entrances and fences. Damage is followed through structures, crops, workers, repair, valuation, resale and NAV.

## Scope

- `skid_loader` - catalog `kind: loader`, `mount: self_propelled`, capabilities `[construct]`, `fuel_l_per_hour: 5`, `fuel_capacity_l: 70`, `lead_time_days: 0`, `ratedLoadT: 1.5`, `suitableConstructTasks: grade/dig/lift/carry`, purchase 3,000,000c.
- `skid_loader_bucket` - same kind/mount, `fuel_l_per_hour: null`, `fuel_capacity_l: null`, `ratedLoadT: 0.8`, tasks dig/lift/carry, 150,000c.
- `skid_loader_blade` - `ratedLoadT: 1.2`, task grade, 180,000c.
- `skid_loader_forks` - `ratedLoadT: 1.0`, tasks lift/carry, 165,000c.
- Coupling paths only: infrastructure assets (ditch, culvert, lane, field entrance, fence, gate, barn, silo, grain bin, well, pump, generator), fields/crops, workers, structures, ledger/NAV.

The four ids are **not** in `starting_fleet`; the opening cash is 10,000,000c, so the loader plus one attachment is affordable at day 1 but the construct chain is acquisition-gated.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeat seeds `2` and `3` specified, not executed |
| Ruleset | `standard` (resolves `realism_v1` defaults) |
| Opening scenario | canonical `standard` via `buildStartingState` |
| Observability | `full` |
| Livestock detail | `herd` declared; `individual` resolved |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 days for infrastructure persistence |

## Evidence classes

- **source-verified** - traced through current `src/farmbench/**` code (every material claim below unless marked otherwise).
- **committed-artifact** - `equipment.json`, the `lat.md/` design docs, `README.md`, `CHANGELOG.md`.
- **runtime-probed** - none. No probe was authorized and none was run.
- **historical** - the prior Dec-16 reports in this folder, used only as leads.

## Overall verdict

**Partially functional.**

The acquisition-to-construct-to-repair-to-sale spine runs through live tools, Night pass and ledger, and the infrastructure failure/drainage coupling is real. But the loader-specific consequence layer (attachment suitability, overload wear, operator safety, tip/rollover injury, spill) is either unreachable from the public surface or has no live caller, and construct is a repeatable near-free condition pump.

## Technical support result

**Partially supported.** Reachable and persisted: purchase/lease, configure stamps, construct work orders for structures and infrastructure, completion condition gain with per-order idempotency stamps, fuel draw and wear with weather multipliers, 100 h/500 km service, breakdown/out-of-service, winter cold-start refusal and cold-exposure loss, fire ignition/loss/cleanup, storm and flood machine damage, repair with parts/downtime, auction/sale/collateral refusals, infrastructure inspect/repair/field-block/drainage derate, and year-boundary persistence.

Not supported by a live caller: loader sub-task suitability for an order, overload wear uplift, tip/rollover injury, loader-operator certification gate, machine spill recording, construct quality/defect, and construct-driven crop compaction.

## Economic result

**Exploitable, not merely profitable.** One completed construct order grants a fixed +10 condition (and its resale/NAV uplift) to a structure or infrastructure asset while charging only loader fuel and wear (roughly 14,500c for a 40-acre pass, ~6,200c for a one-tick pass with caller-small `acres`), and a new order can repeat it until condition 100. On the opening machine shed this is about 285,714c NAV per order. Attachments also carry their own 70 L tanks and service clocks, so the loader family's stated economics (attachments burn through the loader) are not the implemented economics. The loader's own ownership economics (3,150,000c capital against 365-day depreciation) are dominated by this pump rather than by intended construct value.

## Highest-severity findings

- **F-09-A01 (High)** - the loader suitability/overload/operator-safety gate is caller-opt-in and unreachable from work orders; its trigger arguments are not even on the public `configure_machine` schema.
- **F-09-A02 (High)** - bucket, blade and forks are stamped with their own 70 L tanks and accrue engine hours/service clocks.
- **F-09-A03 (High)** - an attachment can be bound as the construct power unit, and a machine can be configured as its own attachment (rating 0.8 -> 1.5).
- **F-09-A04 (High)** - construct is a repeatable near-free condition/NAV pump (about 285,714c NAV for about 14,500c on the opening machine shed, repeatable to condition 100).

## Caveats

- Runtime was not re-probed; no probe is authorized. All dynamic claims are source-derived.
- Seeds 2 and 3 and the 730-day infrastructure persistence horizon were not executed.
- Prior reports in this folder are historical only and are re-adjudicated in `findings-and-fixes.md`.
- The loader family is acquisition-gated, so every chain starts with a purchase.

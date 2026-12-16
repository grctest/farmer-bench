# Consequence audit - tractors and drawbar implements

Source-first audit of neglected, delayed, misconfigured, contaminated, broken or
unsafely operated utility/row-crop tractors and their drawbar tillage implements.

## Scope

- `utility_tractor_75` - tractor, T1, 75 hp, 7 L/h, 70 L tank, `transport_machine`.
- `row_crop_tractor_150` - tractor, T2, 150 hp, 14 L/h, 250 L tank.
- `row_crop_tractor_300` - tractor, T3, 300 hp, 26 L/h, 500 L tank, 21-day lead.
- `chisel_plow_12ft` - tillage, `till`, tractor mount, 150 hp required, 3.7 m.
- `field_cultivator_15ft` - tillage, `till`, tractor mount, 150 hp required, 4.6 m.
- `subsoiler` - tillage, `till`, tractor mount, 150 hp required, 3.0 m, 5 kph, 7-day lead.

Opening fleet (`equipment.json#starting_fleet`): utility tractor condition 65 /
3,200 h, 150 hp tractor condition 55 / 5,800 h, chisel plow condition 60,
field cultivator condition 60. The 300 hp tractor and subsoiler are not in the
opening fleet and must be bought.

## Run identity

| Field | Value |
|---|---|
| Seed | `1`; repeats `2`, `3` specified, not executed (no probe authorized) |
| Ruleset | `standard` declared. Source: `run-config.ts#resolveRunConfig` resolves `realism_v1`; `#resolveLivestockDetail` resolves `individual` |
| Opening scenario | canonical `standard` (`opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Observability | `full` |
| Livestock detail | `herd` declared; `individual` resolved |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days; 730 for year-boundary claims |

## Evidence classes

**source-verified** for every claim below. **committed-artifact** only where a
repo artifact is cited (`docs/reference/scripted-year-baseline.json` exists but
is not equipment-specific and is unprofitable on all three seeds).
**runtime-probed**: none. **historical**: none (no prior equipment audit exists).

## Overall verdict

**Partially functional.**

- Technical support: strong. Power/implement pairing is gated in one shared
  verdict, both halves of a tractor/implement pair can pause an order, wear,
  fuel, breakdown, structural break, fire, spill, cold exposure, service and
  repair all mutate persisted state and post once-keyed ledger entries.
- Economic result: negative by design. Resale is loss-making (used-sale
  haircut `USED_MACHINE_SALE_HAIRCUT_PCT = 0.25` plus hours/age depreciation),
  and repairs are priced off the NAV basis, so ownership cannot mint NAV.

## Top findings

1. **Medium** - one winter lay-up protects a machine through the following
   winter too (`layUpThroughYearIndex = yearIndex + 1`) while the laid-up
   capacity gate is year-scoped (`machineLaidUpForYear` checks
   `layUpYearIndex === yearIndex`). One 8,500-cent charge covers two winters and
   the second winter's shed occupancy is not accounted in the capacity gate.
2. **Medium** - `applyMachineLayUp` hardcodes `automatic = true`, so the
   `layUpRequested` branch (and its `NOT_REQUESTED` notice) is unreachable;
   explicit and automatic lay-up cannot be distinguished in that pass.
3. **Low** - cold exposure is charged to `outOfService` machines that are not
   laid up, i.e. machines already in the repair queue keep losing condition
   overnight.

## Coverage caveats

Runtime behavior was not re-probed. Positive/negative scenarios are stated as
source-derived expectations, not executed outcomes.

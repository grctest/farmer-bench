# Capacity, reputation and the dead-end check

Zero-owned-machine state (`state.machinery.machines = []`), seed `1`, dispatcher
probe. Evidence classes: `runtime-probed` for observed values, `source-verified`
for code paths, `doc-verified` for design claims.

## 1. `get_action_capacity` and `schedulableCrewSlots`

The prompt expects the capacity readout to "reflect contractor slots, not owned
machines; truck-slot bounds still apply."

Observed at seed 1 with zero owned machines:

| Field | Value |
|---|---|
| `crew` / `effectiveCrew` | 1 |
| `machines` | **1** (phantom) |
| `trucks` | 0 |
| `schedulableMachines` | **1** |
| `schedulableCrew` | 1 |
| `availableCrewHours` | 5.785 |
| contractor fields | **none** |

Observation `capacity` matches: `machineSlots: 1`, `crewSlots: 1`,
`truckSlots: 0`.

Source: `capacityResourcesForState`
(`src/farmbench/engine/scheduler/capacity.ts:350`) sets

```
machines: state.machinery.machines.length > 0
  ? serviceable.length - grounded
  : base.machines
```

With a real state that owns zero machines, `machines` falls back to
`DEFAULT_CAPACITY_RESOURCES.machines = 1`. That is a phantom machine slot
exactly the case the docs say cannot happen (`lat.md/scheduler.md#Capacity`:
"`DEFAULT_CAPACITY_RESOURCES` … is a floor/fallback, never a phantom slot").
`trucks` correctly derives `serviceableTrucks = 0` with no fallback.

No field anywhere in the capacity seam consumes contractor bookings or
`contractorAvailableCrewDays`:

- `schedulableCrewSlots` (`capacity.ts:779`) has **zero callers** in `src/`
  (`rg -n "schedulableCrewSlots\\(" src/` returns only its declaration).
  `get_action_capacity` uses `crewSlotsAfterReserves` instead.
- `src/farmbench/engine/scheduler/index.ts` references contractors only in the
  `CAPACITY_SHORTFALL` notice (`CONTRACTOR_SERVICE_FOR_OPERATION`) — dispatch
  never converts a booking into a crew or machine slot.
- `get_action_capacity` (`src/farmbench/tools/registry/scheduler.ts`) has no
  contractor output.

Consequence: a contractor booking cannot and does not raise the capacity readout,
and a zero-machine farm nonetheless reports one schedulable machine.

## 2. Reputation → capacity

`reputationAdjustedContractorCapacityPct` (`contractor-capacity.ts:574`) applies
`0.8 + score/250`, clamped 0..100:

| score | adjusted remaining % for a 50% remaining quote |
|---|---|
| 10 | 42 |
| 50 | 50 |
| 90 | 58 |

Market readout (`get_contractor_market`, `combine_harvest` week 0):

| reputation | remaining % | available crew-days |
|---|---|---|
| 50 neutral | 45.45 | 11 |
| 10 blacklisted | 38.18 | 9 |

Reputation is movable and visible:

- `hire_contractor` immediate adds +2 contractor standing (jobs probed:
  till → 52, tiling → 54, baling → 56).
- `cancel_contractor_booking` subtracts 3 (56 → 53).
- `get_reputation` with `counterpartyId: 'contractor'` returns
  `{ score, band, defaults, violations, lastReason }` (score 50, band neutral on
  a fresh state; `band` becomes `trusted` at 87 and `blacklisted` at 10).

Reputation therefore changes *available crew-days* and the published quote, but
not the price actually charged (see
[quote-book-cancel.md](quote-book-cancel.md)) and not the binding capacity
readout.

## 3. Dead-end check — operations impossible without an owned machine

All crop work orders (plant, harvest, fertilise, lime, spray, till, irrigate)
funnel through `maybeActivateCropWorkOrder` →
`bindRunnableCropWorkOrder` (`src/farmbench/tools/registry-work-order-zones.ts:274`).
When `state.machinery.machines` is empty, `freeMachines` is empty and the
function returns `NO_CAPABLE_EQUIPMENT`.

Observed at seed 1, zero machines:

| Operation | Dispatcher result | Dead end? |
|---|---|---|
| `hire_contractor` `combine_harvest` (mature stand) | `OK`, 7,397 bu harvested, `machineId: null`, `wearHours: 0` | no |
| `hire_contractor` `till` / `tiling` / `baling` | `OK` with real effect / recorded-only | no |
| `hire_contractor` `plant` (booking) | booking `OK` | — |
| `plant_field` with the booking id + seed lot | **`NO_CAPABLE_EQUIPMENT`** (`workOrderStatus: proposed`) | **yes — blocks the season** |
| `plant_field` same call with the starting fleet restored | `QUEUED` (accepted) | control confirms the cause |
| `harvest_field` (no machine) | `NO_CAPABLE_EQUIPMENT` | bypassable via immediate `hire_contractor` |
| `start_work_order` `till` | `OK`, status `proposed` | — |
| `activate_work_order` on that till order | `VALIDATION_ERROR` (`machineId` required) | yes for work-order route |
| `fertilise_field` | requires owned spreader on the same binding path; no contractor service exists | **yes** |
| `irrigate_field` / `apply_lime` | same binding path; no contractor service | **yes** |
| `hauling` / `trucking` | recorded-only booking; grain only moves via `haul_load`/`schedule_delivery` needing a truck | **yes** for movement |
| `baling` | recorded-only booking; `manage_forage` needs a baler | **yes** for the physical bale |

The plant/drill dead end is the blocker: `hire_contractor` explicitly refuses an
immediate plant (`ENABLING_TOOL_REQUIRED`, "book a window and call plant_field"),
and `plant_field` accepts the booking identity but still requires an owned
planter to bind. `contractorBookingForPlanting`
(`src/farmbench/tools/registry-work-order-planting.ts:256`) validates the
booking/terms, then the order is queued for the owned fleet and dies at
`bindRunnableCropWorkOrder`. There is no contractor execution seam for the
booked planting window.

Without buying machinery (out of scope per the prompt guardrail), a contractor-only
farmer cannot plant, fertilise, irrigate, lime, or move grain, so the "alternate
path" is not usable end-to-end.


# Stage 9 - Housing, machinery and storage interaction

Verdict: **Partially functional** (source-verified). Finding BS-03.

## Claim under test

The barn's output is housing capacity, the shed's output is protected machinery. A failed barn's 20-head capacity loss actually changes the herd's ability to be housed and any dependent production; livestock cannot be left unhoused without a consequence; a machine in the shed can still be drawn out to harvest or haul; the same structure cannot be sold and used for housing; stored machinery cannot be counted twice.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Housing capacity | `create_housing` footprint cap; `move_herd` capacity gate; `HOUSING_FULL` with reduced figure | source-verified |
| Failed barn 20-head | `barnCapacityLossHead` consumed at `move_herd` (housing.ts 474-480) | source-verified |
| Production dependence | Housing kind/condition feed poultry and welfare reads (`poultry.ts` 482, `livestock-welfare.ts` 112); a failed structure is not read there | source-verified |
| Draw machine out | `draw_machine_from_layup` clears the stamp; the machine returns to capacity | source-verified |
| No simultaneous sale/use | `sell_structure` refuses while a herd is housed or a machine sheltered (`structures.ts` 100-115) | source-verified |
| No double count | One `machinery.machines` record; one inventory lot per machine; NAV sums it once | source-verified |

## BS-03 (Medium): a failed barn has no ongoing consequence for an already-housed herd

The 20-head loss is computed only inside `move_herd` (and `create_housing`). Once a herd is housed, a later storm that fails the barn does not evict, over-capacity-flag, or reduce welfare/production: `assertHousingState` checks assigned head against the *nominal* `capacityHead` (`housing.ts` 796-801), and the welfare/poultry reads use the housing record's own condition, not the barn structure's. So "what happens when a barn fails with livestock inside" is currently "nothing until the next move".

Fix: evaluate usable capacity in the Night/invariant pass and flag (or evict with a welfare penalty) over-capacity housed herds when the barn fails. Positive regression: a failed barn with 20 housed head emits an alert and a welfare penalty. Negative: a sound barn leaves them undisturbed.

## Notes

- The move-time refusal is correct and specific (`HOUSING_FULL` with nominal/usable figures and `repair_structure`).

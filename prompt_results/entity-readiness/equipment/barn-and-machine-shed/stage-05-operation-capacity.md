# Stage 5 - Operation and capacity

Verdict: **Fully functional** (source-verified).

## Claim under test

Barn head capacity and shed square footage are real constraints. Livestock placement refuses to exceed barn capacity; equipment lay-up consumes shed space and is idempotent; an operator or contractor work order is required and queued when busy. A machine in lay-up leaves field availability, and drawing it out restores availability without minting condition.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Barn capacity refusal | `checkHousingCapacity` (`housing.ts` 685) -> `HOUSING_FULL` on `move_herd`; failed barns reduce usable capacity (`housing.ts` 474-480) | source-verified |
| Shed space | `coveredShedForLayUp` checks `freeSqFt >= SHED_SQ_FT_PER_IMPLEMENT`; `SHED_FULL` otherwise (`machinery-logistics.ts` 1609-1644). BS-05: the slot is flat per implement, not sized by the machine. | source-verified |
| Lay-up idempotency | `ALREADY_LAID_UP` when laid up for the current year (`machinery-logistics.ts` 1599-1608) | source-verified |
| Availability removed | `machineLaidUpForYear` keeps a laid-up unit out of work capacity (`machinery.ts` 769+); activation refuses `MACHINE_LAID_UP` | source-verified |
| Draw restores | `draw_machine_from_layup` clears the laid-up stamp, year stamps and shed reference and does not touch condition/resale (`machinery-logistics.ts` 1943-1990) | source-verified |
| Work order | Lay-up is a tool action posting 8,500c; field work binds operators through the scheduler | source-verified |
| Sale clears references | `sell_structure` is refused while a herd is housed or a machine sheltered (`structures.ts` 100-115), and if permitted clears stamps (304-330) | source-verified |

## Notes

- A machine drawn out of lay-up keeps its worn condition; drawing out does not repair it.
- A herd cannot be moved into a full or failed barn, and the refusal names the enabling tool.

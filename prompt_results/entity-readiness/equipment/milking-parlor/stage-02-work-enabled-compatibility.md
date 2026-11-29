# Stage 02 — Work enabled and compatibility — Milking parlor

**Stage verdict: Fully functional (source-verified).** Prior "defaults to one cow" finding now fixed.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| Exactly one milking work-order entry, schema admits cow IDs/stalls/frequency | `TOOL_REGISTRY`; `livestock/registry-livestock.ts` | source-verified |
| `checkMachineConfigure` binds parlor, operator skill, herd | `machinery.ts#checkMachineConfigure:701`; `registry-livestock.ts:943-951` | source-verified |
| 6 stalls cap concurrent cows; over-capacity queues/rejects | `scheduler/machine-capability.ts`; `registry-livestock.ts:1544-1545` | source-verified |
| Default collect milks ALL clean cows, not one (prior finding fixed) | `registry-livestock.ts:952-969` | source-verified |

## Complete trace
- **Public tool/action:** `configure_machine`, milk collect work order (`collect_livestock_product`), `sell`.
- **Registration/availability:** one entry per action; parlor gate requires delivered machine.
- **Handler:** `milkedCowIds = explicitIds ?? cleanIds` where `cleanIds` filters by `checkAnimalSaleAllowed` (`:962-969`).
- **Engine mutation:** per-cow milk/components written only to milked IDs; stall-hours charged via `parlorMilkingHours`.
- **Scheduler/Night:** milk settlement at tick.
- **Persisted state/invariants:** per-cow fields persist; no phantom herd-wide mint.
- **Observation/alert:** specific codes; status publishes parlor state.
- **Ledger/NAV:** milk valued from persisted lot.
- **Evidence class:** source-verified; `parlor-cow` resolved.

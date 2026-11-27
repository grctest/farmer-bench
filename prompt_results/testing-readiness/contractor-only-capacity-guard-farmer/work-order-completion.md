# Work-order completion

Future bookings now settle through Night into real crop state; immediate contractor hires post real field effects even on a zero-machine farm.

- **S** `src/farmbench/tools/registry/machinery.ts#hire_contractor` immediate path maps services to operations (`combine_harvest→harvest`, `spraying→spray`, `till→till`, `plant/drill→plant`) and settles harvest/spray/till through the shared handlers; `plant/drill` immediate use is refused with `ENABLING_TOOL_REQUIRED` (`:2066–2087`) and `ENABLING_TOOL_REQUIRED` is now a registered canonical code (`src/farmbench/tools/tool-codes.ts:288,701`). Hauling/trucking require a booked lot (`ENABLING_TOOL_REQUIRED` → `schedule_delivery`, `:2551`).
- **S** `src/farmbench/engine/coop-system.ts#settleDueContractorBookings` (`:886`) is called on Night from `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (`:702`): it charges due bookings once (dedupe notice id), defers up to 3 days for cash/soil, expires stale windows with a 25% forfeiture, applies harvest field effects through `contractorBookingFieldEffect`, and for sprays requires a matching `spray_field` application. Plant/drill bookings are consumed by `plant_field` via `contractorBookingId` (`src/farmbench/tools/registry-work-order-planting.ts:119–173`), with `BOOKING_ALREADY_USED` and `BOOKING_WINDOW_CLOSED` guards.
- **S** `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` settles the same work-order shape used by owned machines; contractor hire appends a completed order with `machineId:'CONTRACTOR'` in the immediate path (machinery.ts `:2997`).
- **STALE** "future bookings never become work orders" is fixed by the Night seam above. Residual gap: `contractor_booking` is booked in *start* week only, so an overlapping later booking's crew-days are not consumed in the overlapped week (see `cancellation.md`).

Verdict: booking → crop-state settlement is wired; capacity accounting for multi-week windows is the remaining hole.

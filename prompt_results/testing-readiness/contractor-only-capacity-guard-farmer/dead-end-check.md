# Dead-end check

Checks whether any operation is impossible without an owned machine even when contractor capacity exists. No machinery was bought to work around a dead end.

## Documented intent
- `lat.md/tool-catalog.md` machinery/markets tool groups; `lat.md/scheduler.md#Work orders`.

## Current source / observation
- `hire_contractor` documents `combine_harvest`, `spraying`, `hauling`, `trucking`, `till`, `plant`, `drill`, `baling`; immediate `plant`/`drill` use is refused (book a future window + `plant_field`), and `bookOnly` spraying locks crew without crop effect until `spray_field`. `[source-verified]` (`machinery.ts:2023,2066–2078,2195–2249`).
- The public tool registry exposes the needed enabling tools (`plant_field`, `spray_field`, `schedule_delivery`) for the booked paths. `[source-verified]`.

## Finding
- **CG-2 (Design, still open):** a zero-machine farm must chain `hire_contractor(bookOnly) → plant_field/spray_field`; there is no single public call that performs a complete plant/spray job from a booking, and the capacity readout (CG-1) does not advertise this chain. This is a discoverability/design constraint, not an engine dead end. `[source-verified]`.

## Verdict
Engine hard dead end: **not found**. Usability of the alternate path: **constrained**.

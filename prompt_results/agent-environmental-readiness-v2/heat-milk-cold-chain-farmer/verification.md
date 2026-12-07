# Verification

## Method

Static review of `src/farmbench/` and the named `lat.md/` docs. No shell
execution and no live model provider (operator constraint); the fixed-seed
365-day persona was reasoned about from the code paths.

## Sources checked

- Docs: `livestock.md` (Dairy and processing), `enterprise-economics.md`, `weather.md`, `tool-domains.md`, `tool-catalog.md`.
- Code: `dairy-operations.ts`, `livestock-tick.ts`, `livestock.ts`, `tools/registry/animal-care.ts`, `tools/registry/foundation.ts`, `observe-alerts.ts`, `observe.ts`, `observe-views.ts`.

## Reified checks behind the headline findings

- F-H1: `coolerFailure = isEventActive(state.events, 'cooler_failure', ...)` in `livestock.ts`; `service_cooler` writes only `herd.cooler` in `animal-care.ts`.
- F-H2: the `dumpedMilkLossCents` block is guarded by `tankDumpShareValue >= 1`; `productUnitsPerHead` receives `tankDumpShareValue` for production only.
- F-M1: every `bulkTankObservation` call passes a one-element array.
- F-M3: `get_herd_status` uses a boolean warm test rather than `dumpShare`.
- F-M4: `nextTankTempC` returns `Math.min(ambient, Math.max(TANK_TEMP_TARGET_C, ...))`.

## Not verified

- Realized profit difference between managed and unmanaged tanks over a fixed
  seed (needs a run, out of scope without shell/live execution).

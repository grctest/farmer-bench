# Stage 4 — Burn authority (`diesel`)

Field operations debit litres from the persisted tank using a catalog per-hour rate and keep the 5 L reserve floor through `fuelBurnAgainstReserve`, which has live Night and tool callers.

## Evidence matrix

| Aspect | Source symbol (current) | Evidence class | Status |
|---|---|---|---|
| Per-hour rate | `fuel_l_per_hour` from catalog with fallback `FALLBACK_BURN_L_PER_H` / 12 L/h (machinery-system.ts:600-618) | source-verified | present |
| Reserve helper | `FUEL_TANK_RESERVE_L = 5` (machinery.ts:1121); `fuelBurnAgainstReserve` (:1221-1238) | source-verified | present |
| Live callers | machinery-system.ts:364, registry/inputs.ts:966 | source-verified | present |
| Low-reserve alert | `FUEL_RESERVE_LOW` (machinery.ts:1186; machinery-system.ts:1455+) | source-verified | present |
| Caller quantity | burn derived from catalog rate, not a caller litre quantity | source-verified | present |

## Complete trace

- **Public tool/action:** field work orders / `order_input` fuel draw; no caller-declared burn litres.
- **Registration/availability:** shared registry chain.
- **Handler:** computes burn from catalog rate; applies `fuelBurnAgainstReserve`.
- **Engine mutation:** tank reduced only by usable litres above 5 L; `dry` flag stalls further work.
- **Scheduler/Night caller:** machinery-system nightly burn pass.
- **Persisted state/invariants:** tank floor preserved across ticks.
- **Observation/alert:** low-reserve notices and `usableL` disclosed.
- **Ledger/NAV:** fuel expense posted at fill/purchase; burn consumes stored value.

## Related findings

None on this stage.

## Resolved / now-fixed

Burn authority and reserve floor confirmed live and state-derived.

## Evidence class note

All claims **source-verified**; no runtime probe. Back: [README.md](README.md) · [findings-and-fixes.md](findings-and-fixes.md) · [verification.md](verification.md)

## Renewal (current source)

Renewed 2026-11-30 by direct source read. This stage is **fully functional at source level** in current source; current symbol(s) verified: `fuel-pricing.ts`, `machinery-system.ts`, `machinery.ts`, `scoring.ts`, `supply-shocks.ts`, `machinery-logistics.ts`. No open finding is carried by this stage in current source. No runtime provider or full suite was run.

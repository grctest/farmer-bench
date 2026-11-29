# Stage 05 — Operation, capacity, buffers and refuelling — TMR mixer wagon

**Stage verdict: Partially functional (source-verified).** Phantom 100 L tank (active finding); short components queue.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| 5 L/h burn; 120¢/L + 15¢/L; 2%@500, 5%@1,000 | `inputs.ts:945-954`; `machinery.ts#dieselQuoteCentsPerL:1152` | source-verified |
| `TMR_DEFAULT_TANK_CAPACITY_L = 100` used as `tankBeforeL` (active finding) | `inputs.ts:109`, `:965` | source-verified |
| `fuelCapacityL` not stamped for a no-tank mixer (`:1052-1054`) | `inputs.ts:1051-1055` | source-verified |
| Short feed component queues with actionable step | `inputs.ts#mixTmr` component check | source-verified |
| 0.5 h attach + 8 kph travel only where the asset moves | `machinery.ts:663`; `machinery-configure.ts:241` | source-verified |

## Complete trace
- **Public tool/action:** `mix_tmr`, `refuel`.
- **Registration/availability:** mix entry; no catalog tank on this tractor-drawn implement.
- **Handler:** `tankBeforeL = selected.fuelTankL ?? 100`; `fuelBurnAgainstReserve` debits phantom tank; `FUEL_RESERVE_LOW` at 5 L.
- **Engine mutation:** `fuelTankL` stamped with `tankAfterL` on a unit with no `fuelCapacityL` (`inputs.ts:1051-1055`).
- **Scheduler/Night:** feed buffers via `storageCapacityAvailable`.
- **Persisted state/invariants:** integer litres/cents; feed lots persisted.
- **Observation/alert:** `FUEL_RESERVE_LOW` with `enablingTool: refuel`.
- **Ledger/NAV:** diesel posted once per mix.
- **Evidence class:** source-verified (finding `tmr-tank`, Medium).

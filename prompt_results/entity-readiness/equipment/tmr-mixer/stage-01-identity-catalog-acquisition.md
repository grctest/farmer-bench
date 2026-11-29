# Stage 01 — Identity, catalog and acquisition — TMR mixer wagon

**Stage verdict: Fully functional (source-verified).** Runtime not probed; economics not established.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `tmr_mixer`, T1 specialist, mount tractor, 3.5M/1.8M/78k, 7 d, 5 L/h, no catalog tank, `construct` | `catalog/data/equipment.json`; `equipment.ts#parseEquipmentCatalog:177` | source-verified |
| Used mint 58/2,000 h; lease is a cash flow with expiry, not free asset | `machinery.ts:1122-1123`; `lease_machine` handler | source-verified |
| Acquisition stamps no on-board tank (catalog `fuel_capacity_l:null`) | `machinery.ts#catalogFuelStamp:149`, `#loaderFuelStamp:132` | source-verified |
| Specialist-domain gating admits qualified agent | `machineTierAllowedFor`; `active-domains.ts` | source-verified |

## Complete trace
- **Public tool/action:** `buy_machine`, `lease_machine`, `get_machinery_status`.
- **Registration/availability:** single entry; T1 specialist gate; tractor-mounted implement.
- **Handler:** `buy_machine:800` dedups and stamps lead; lease charges monthly + expiry.
- **Engine mutation:** append `MachineState` with `configure` from options; balanced ledger post.
- **Scheduler/Night:** delivery at lead ordinal; unconditional odometer.
- **Persisted state/invariants:** per-unit stamps persist; `assertStateInvariants`.
- **Observation/alert:** status publishes condition/hours/`configure`.
- **Ledger/NAV:** cash↔equipment once; NAV via resale helpers.
- **Evidence class:** source-verified; **runtime-probed: none.**

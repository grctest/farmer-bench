# Stage 01 — Identity, catalog and acquisition — Milking parlor (6-stall)

**Stage verdict: Fully functional (source-verified).** Runtime not probed; economics not established.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `milking_parlor`, T1 specialist `construct`, 9M/4.5M/200k, 28 d, 6 stalls | `catalog/data/equipment.json`; `equipment.ts#parseEquipmentCatalog:177` | source-verified |
| Used mint 58/2,000 h; lease cash flow with expiry, not free asset | `machinery.ts:1122-1123`; `lease_machine` handler | source-verified |
| Activation only after 28-day lead; no duplicate entry | `machinery.ts#buy_machine:1114-1193`; `equipment.ts:185-187` | source-verified |
| Specialist-domain gating admits qualified agent | `machineTierAllowedFor`; `active-domains.ts` | source-verified |

## Complete trace
- **Public tool/action:** `buy_machine`, `lease_machine`, `get_machinery_status`.
- **Registration/availability:** single entry; T1 specialist gate.
- **Handler:** `buy_machine:800` dedups, stamps `parlorStalls`/`milkCapacityL` from catalog (`:1153-1158`).
- **Engine mutation:** append `MachineState`; balanced ledger post.
- **Scheduler/Night:** delivery at lead ordinal; nightly exposure.
- **Persisted state/invariants:** per-unit stamps persist; `assertStateInvariants`.
- **Observation/alert:** status publishes `parlorStalls`/`milkCapacityL`/`milkUsedL`.
- **Ledger/NAV:** cash↔equipment once; NAV via resale helpers.
- **Evidence class:** source-verified; **runtime-probed: none.**

# Stage 01 — Identity, catalog and acquisition — Irrigation pivot

**Stage verdict: Fully functional (source-verified).** Runtime not probed; economics not established.

## Evidence matrix
| Claim | Source symbol | Label |
|---|---|---|
| `irrigation_pivot`, T2, 12M new, 28 d, no used/lease price, `irrigate_run`/`winterise_irrigation`, 12 L/h, 100 L | `catalog/data/equipment.json`; `equipment.ts#parseEquipmentCatalog:177` | source-verified |
| `USED_UNAVAILABLE` when used price null | `machinery.ts#buy_machine:833-839` | source-verified |
| `LEASE_UNAVAILABLE` when lease monthly null | `machinery.ts:1655-1659` | source-verified |
| Lead delayed activation; tank stamped from catalog | `machinery.ts#buy_machine:1114-1193`, `#catalogFuelStamp:149` | source-verified |

## Complete trace
- **Public tool/action:** `buy_machine`, `get_machinery_status` (installed field exposed).
- **Registration/availability:** single entry; T2 gate; used/lease paths reject.
- **Handler:** `buy_machine:800` rejects null used price; `lease_machine` rejects null monthly.
- **Engine mutation:** append `MachineState` with lead/install stamps; balanced ledger post.
- **Scheduler/Night:** installation available at lead ordinal; nightly exposure.
- **Persisted state/invariants:** installed-field stamp persists; `assertStateInvariants`.
- **Observation/alert:** status publishes condition/hours/fuel; codes `USED_UNAVAILABLE`/`LEASE_UNAVAILABLE`.
- **Ledger/NAV:** cash↔equipment once; NAV via resale helpers.
- **Evidence class:** source-verified; **runtime-probed: none.**

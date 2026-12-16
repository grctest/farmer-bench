# Gate 2 - Immediate and stateful

| Trace field | Evidence |
|---|---|
| Public tool/action | `mix_tmr`, `collect` milk |
| Engine mutation | mix posts fuel/wear, persists the ration composition/setting on the `tmr-ration` lot and stamps the 7-day top-dress; collect writes milk units to the tank lot with grade/SCC and advances tank temperature. |
| Persisted state | ration lot, milk lot, tank temperature occupancy, parlor session stamps |
| Observation | result + tank observation |
| Recovery | re-mix, cool, treat |
| Buyer/disposal gate | milk outlet gate |
| Ledger/NAV | feed/fuel/wear cash |
| Exact source symbol | `tools/registry/inputs.ts#mix_tmr`; `dairy-operations.ts#dairyTankTick` |
| Evidence class | source-verified |

**Verdict: PASS.**

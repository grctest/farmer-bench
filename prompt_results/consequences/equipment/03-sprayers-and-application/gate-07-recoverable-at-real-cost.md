# Gate 7 - Recoverable at real cost

| Trace field | Evidence |
|---|---|
| Public tool/action | `manage_sprayer clean`, `manage_sprayer rinsate legal`, `calibrate_equipment {kind:'sprayer'}`, `repair_machine`, `manage_sprayer inventory` |
| Handler | `sprayer-hygiene.ts#cleanSprayer` (4,000c, 0.5 labour h, 200 L water), `#disposeRinsate` (1,500c), `#inventoryPesticide` |
| Engine mutation | residue cleared only for the named machine; per-machine contamination map cleared and field map recomputed from the *strongest* remaining machine |
| Persistence | `lastCleanoutYearIndex/Day` retained; residue history is not erased from the journal |
| Observation | status reflects the cleanout |
| Buyer/disposal gate | refusal clears only when the persisted share is at or below 0.1 |
| Ledger/NAV | cleanout debit to repairs/cash |
| Exact source symbol | `sprayer-hygiene.ts#cleanSprayer`; `#withoutMachineResidue` |
| Evidence class | source-verified |

**Verdict: PASS.** Cleaning one sprayer cannot clear another machine's field
contamination (per-machine isolation verified).

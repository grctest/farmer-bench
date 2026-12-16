# Gate 3 - Progressive and bounded

| Trace field | Evidence |
|---|---|
| Public tool/action | repeated hauls; delay a wet load; overload |
| Engine | `machinery-system.ts#roadHaulBurnL` (distance x L/km x loads), `machinery.ts#applyMachineWear` (cap 5/pass), `#breakdownHazard` (cap 0.25/0.6), `storage-logistics.ts#advanceWetHoldingClocks`, `#grainQualityDecayBu`. |
| Integer/bounds | payload bushels floored; axle limit integer lb; wet-holding days integer |
| Persistence | truck wear/hours, lot wet clock, quality |
| Observation | wet holding and quality alerts |
| Recovery | dry the lot, repair |
| Buyer/disposal gate | grade follows the lot |
| Ledger/NAV | fuel and repair once |
| Exact source symbol | `machinery-system.ts#roadHaulBurnL`; `storage-logistics.ts#advanceWetHoldingClocks` |
| Evidence class | source-verified |

**Verdict: PASS.** Degradation grows with trips and delay under clamps.

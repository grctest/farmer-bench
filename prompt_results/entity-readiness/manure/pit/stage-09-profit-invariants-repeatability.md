# Stage 09 — Profit, invariants and repeatability — manure pit

Gate classification: **Invariants Partial (F-07, F-10); Economics source-derived only; Repeatability Partial (F-08)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: facility cost 1.2¢/kg capacity, expensed to `storage` | `manure-storage.ts:208-230`, `:261-267` |
| source-verified: overflow fine 12,000¢ per over-capacity night | `manure-storage.ts:41`, `:384-390` |
| source-verified: catalog manure price 2¢/kg; provisional 1.2¢/kg | `catalog/data/products/livestock.json` (`manure`), `manure-storage.ts:470` |
| source-verified: no manure bucket in NAV | `engine/scoring.ts#navCore:722-743`, `#FORCED_LIQUIDATION_HAIRCUTS:751-779` |
| source-verified: invariants cap 12/12/24 hardcoded | `state/invariants-extra.ts#assertManureStorageState:1067-1073` |
| source-verified: `runTick` validates after systems | `engine/tick.ts:99-105` |
| committed-artifact: reference year profitability is seed-specific | `README.md:3-5`, `CHANGELOG.md:5-9` |

## Full implementation trace

Public tool/action: entire loop via `manage_manure`, `apply_manure`, `file_report`, `get_mmp_status`, `sell_bulk_lot`.

Schema/registration: all present exactly once; no placeholder manure tool.

Availability: registration requires cash; hauling requires level and freight budget; compliance filing requires 500 effective AU.

Handler → engine mutation: registration debits cash; Night fill/fines debit cash; haul sell credits cash; compost application debits `fertilizer` via `applySoilAmendment`; MMP filing debits `professional_fees`.

Scheduler/Night: `advanceManureStorageNight`, `sweepMmpDeadlines`, `inspectionLotteryNight`, `advanceWasteNightTick` and `advanceWasteInspectionNight` all run in the finance/scheduler chain.

Observation/alert: partial (stage 07).

Ledger/NAV/settlement: each posting is balanced, but the registration cost has no capitalized asset, so NAV falls by the full registration amount; no liability bucket records pending overflow or MMP fees.

Invariants: `assertStateInvariants` passes on well-formed states; `assertManureStorageState` duplicates cap literals and does not check windrow feedstock against facility level.

Evidence class: source-verified arithmetic; no runtime probe.

## Economics (source-derived, not runtime)

For a 100,000 kg pit, registration debits 100,000 × 1.2 = **120,000¢** with no NAV offset. One over-capacity night debits 12,000¢. A 10,000 kg sale at catalog 2¢/kg yields 20,000¢ gross less freight, but the lot re-sale path can credit that 20,000¢ a second time (F-02), which is a mint, not profit. No fixed-seed 365-day pit-specific margin was measured; generic reference-year profitability does not establish pit profitability.

## Conclusion

State and cash survive a tick, but repeatability is limited by the never-reset `hauls` cap and economics are structurally cash-negative at registration with no NAV credit. No runtime success is claimed.

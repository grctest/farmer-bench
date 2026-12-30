# Gate 8 — Valued and refused correctly

Requirement: crop lots and planter sale/collateral use the same population, contamination, safety and condition truth; no caller label upgrades them.

## Trace tuple

| Outlet | Truth consumed | Gate / refusal | Evidence |
|---|---|---|---|
| Planter resale (`sell_machine`) | `MachineState.resaleValueCents` from `withRecomputedResale`/`realisticResaleValueCents` — condition + full-condition basis | refuses `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE` (checks both `machineId` and `equipmentId`), `MACHINE_IN_USE`, sprayer residue/uncontained spill; ignores caller price keys | source-verified |
| Auction (`auctionToolEntries`) | condition-derived quote; `auctionSettlement` 3% commission + flat transport | auction listing/terminal state | source-verified |
| Collateral (`resolveCollateralValueCents`, finance applications) | collateral value; lien release/payoff via `programsState.applications` | `lienSaleGuard` blocks sale while pledged | source-verified |
| Crop lot grade / price | `cropStand` population/stand, compaction and seed lot factors feed yield/quality; `soilGradingQualityFactor` at harvest | harvest completion; buyer grade uses lot grade/quality | source-verified |
| Contaminated seed/crop refusal | `seedLotExitGate` / `SeedLotContaminationKind` / `SEED_REMEDIATION_COST_CENTS` / `MAX_SEED_CONTAMINATION_DOCK_PCT` | **dead code — zero callers, no producer** | source-verified |
| Miscalibrated planter resale | calibration stamp is **not** read by `realisticResaleValueCents` or `sell_machine` | no discount / no refusal | source-verified |
| Fouled planter resale | `foulingPct` not read by resale/sale | no discount / no refusal | source-verified |
| Spill history | `machine.spill` cleared on cleanup; not read by resale | no residual discount; cleanup charge already posted | source-verified |

## Anti-laundering attempts

| Attempt | Result |
|---|---|
| Relabel planter value on sale | Ignored: `IGNORED_SELL_MACHINE_PRICE_KEYS` echoed in `ignoredArgs`; engine quote used |
| Sell leased / liened / in-use planter | Refused (`LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE`) |
| Sell under the other id (equipmentId vs machineId) to dodge lien | Guard checks both spellings |
| Reset calibration by repairing | Repair job does not clear `calibrationDays`; overdue persists (correct) |
| Reset fouling by selling | Sale does not check fouling at all — buyer can receive a fouled planter at full condition price (gap) |
| Route contaminated seed to a weaker buyer/collateral path | No contamination state exists, so the pathway cannot be exercised; gate is absent, not bypass-proof |
| Year rollover to reset compaction/calibration | No reset code paths found |

## Gate result

**Partially functional.** Condition, lease, lien, in-use and sprayer-hygiene truth flows cleanly into sale/auction/collateral, and caller price labels cannot upgrade. Calibration lapse, fouling and spill history are not priced into planter resale/collateral, and the seed/crop contamination refusal gate is dead.

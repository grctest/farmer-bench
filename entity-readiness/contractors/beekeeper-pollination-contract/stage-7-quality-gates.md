# Stage 7 — Service quality and gates

**Stage verdict: Partially functional.** Seam placement and on-farm contribution stop are real, and the per-crop hive densities are correct — but nothing sizes the accepted contract to the per-acre requirement and shortfall does not reduce the fee.

## Evidence matrix

| Claim | Evidence class | Source | Result |
|---|---|---|---|
| Rented colonies land on contracted field through seams | source-verified | `registry-apiary-contracts.ts:297-311`; consumed `bees.ts:1216-1219,1322-1326` | PASS |
| Pumpkin 1, canola/sunflower/potato/alfalfa 0.5, soybean 0.25 hives/acre | source-verified | `CROP_POLLINATION` `bees.ts:457-473`; `requiredHivesPerAcre` `:476-478` | PASS |
| Hives stop contributing on-farm when rented | source-verified | Nectar zeroed (`bees.ts:975-985`); excluded from `effectiveHives` (`agronomy.ts:661`) | PASS |
| Shortfall in hives reduces pollination rather than silently succeeding | source-verified | `pollinationFactor` coverage (`bees.ts:517`) falls with fewer effective hives; accept-time shortfall rejected (`registry-apiary-contracts.ts:277-283`) | PASS |
| Contract is sized to the field's per-acre requirement | source-verified | `requiredHivesPerAcre` has no caller in `accept_contract` or settlement (grep); `PollinationOffer` has no acres/requiredHives (`:21-31`) | **FAIL (BP-06)** |
| Fee reflects a coverage shortfall | source-verified | `settlementCents = fee × fulfilled × feeFactor` (`bees.ts:1371-1380`) with no coverage term | **FAIL (BP-06)** |
| Spraying a blooming field beside rented hives is checked | source-verified | `beeHazardYieldFactor` (`crop-completion.ts:1090-1106`) uses `coloniesForaging` from active contracts; `beekeeperFallout` (`apiary-quality.ts:859-876`) docks 25% and hits standing | PASS |
| Apiary quality gates do not conflict with rental | source-verified | Stand-plan gate applies to manual `place`/`plan_move` (`registry-apiary-upkeep.ts:119-149`), not accept-time seam write | PASS |

## Full trace

- **Public tool/action + exact schema.** `accept_contract {offerId,hiveCount,fieldId?,cropId?}`; schema stage 5.
- **Registration/availability predicate.** Stage 1.
- **Handler.** `registry-apiary-contracts.ts:228-324`; no call to `requiredHivesPerAcre` and no `acres` read.
- **Engine mutation.** Contract + seams appended; no yield variable written.
- **Scheduler/Night caller.** Apiary tick `bees.ts:738-1520`; agronomy tick `agronomy.ts:656-733`; crop settlement `crop-completion.ts:1092-1147`.
- **Persisted state + invariants.** `CROP_POLLINATION` table read by `pollinationFactor`; contract colony membership validated `invariants-livestock.ts:449-460`.
- **Observation/alert.** `predictedFloweringDay` (stage 3); `beeHazardYieldFactor` penalty is silent to the agent except via apiary alerts (`bees.ts:618-725`).
- **Ledger/NAV settlement.** Full fee regardless of per-acre coverage (`bees.ts:1371-1380`); yield effect is negative/absent (BP-02).
- **Evidence class:** source-verified; runtime not re-probed.

## Findings

- **BP-06 (Medium)** — no per-acre sizing and no coverage-based fee adjustment. See `findings-and-fixes.md`.
- **BP-02 (High)** — rented colonies produce no positive yield effect (stage 2).

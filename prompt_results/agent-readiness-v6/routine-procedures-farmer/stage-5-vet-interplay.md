# Stage 5 - Vet interplay

Trace `call_vet`, `pregnancy_check`, `assist_birth`, and `treat` alongside routine work, including ledger-derived cash and shared withdrawal state.

Verdict: **Functional** (source-verified).

## Evidence matrix

| Action | Evidence | Class |
|---|---|---|
| `call_vet` | Handled by `callVetLivestock` in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts`; fee posted to `veterinary`/`cash` with `accountBalanceCents` on the ledger. |
| `pregnancy_check` | `pregnancyCheckLivestock` writes health-programme preg-check evidence and returns `pregCheckRecordId` (`registry-livestock-husbandry.ts:730-750`). |
| `assist_birth` | Window-gated, method-priced, operator-skill-seeded; posts `veterinary`/`cash` from the ledger (stage 5 of the neonatal audit). |
| `treat` | `treatLivestock` records a treatment through `src/farmbench/engine/livestock-health.ts#recordTreatment` with product, dose and withdrawal; `withdrawalTicksRemaining` gates sales. |
| Shared withdrawal | Routine complications append a treatment with 14-day withdrawal to the same `herd.treatments` array (`routine-husbandry.ts:278-295`, `:320-330`), so `livestockSaleGate` and `matchingWithdrawalActive` see them beside vet treatments. |
| Cash agreement | All four recompute cash from the ledger rather than subtracting. |

## Trace

- Routine complication -> treatment record `routine:<procedure>` -> withdrawal blocks milk/meat sale.
- Vet treatment -> same array -> same gate.
- No second withdrawal table exists; the sale gate is the single authority.

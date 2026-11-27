# Stage 5 — Vet interplay (partially functional)

`call_vet`, `pregnancy_check`, `assist_birth` and `treat` are actions on the same `manage_livestock` tool and share withdrawal and ledger truth with routine complications; routine procedures are not scheduled programmes.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | action table `src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1657-1661` (`call_vet`, `pregnancy_check`, `assist_birth`, `treat`) |
| Reachable | Pass | source-verified | same herd/tool prerequisites as routine work |
| Executed | Pass | source-verified | `lat.md/livestock-systems.md#Routine procedures` states fee postings derive `finance.cashCents` from freshly posted ledger |
| Effective | Pass | source-verified | `recordTreatment` (`src/farmbench/engine/livestock-health.ts#recordTreatment`) shared by `applyRoutineProcedure` (`routine-husbandry.ts:255`) and SCC/mastitis (`herd-health-programme.ts:~285`) |
| Observable | Partial | source-verified | routine treatment id `proc-${day}-${procedureId}` omits year/herd; no dedicated routine-follow-up alert |
| Settled | Pass | source-verified | veterinary/cash ledger pairs recompute cash |
| Repeatable | Pass | source-verified | withdrawal gate reads persisted treatment rows |

## Trace

A complication stamps `recordTreatment(herdId, 'routine:<procId>', clock.ticks, 56, undefined, 'proc-<day>-<procId>')`; 56 ticks = `COMPLICATION_WITHDRAWAL_DAYS (14) * 4`. The same `livestockSaleGate` withdrawal branch (`saleGateForHerd(herd, herd.treatments ?? [], currentTick, animalIds)`) consumes it at `livestock-sale-gate.ts#livestockSaleGate`. Vet actions remain unchanged by the routine path except for the ledger-derived cash fix (design doc, source-verified at `lat.md/livestock-systems.md#Routine procedures`).

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| Shared withdrawal truth | source-verified | `routine-husbandry.ts:255`; `livestock-sale-gate.ts#livestockSaleGate` |
| Ledger-derived cash after vet fees | source-verified | `lat.md/livestock-systems.md#Routine procedures` |
| Routine treatment id lacks year/herd | source-verified | `routine-husbandry.ts:259` |

Finding: RP-02 (dead follow-up deadline); low ID-uniqueness risk noted under RP-03. No runtime probe.

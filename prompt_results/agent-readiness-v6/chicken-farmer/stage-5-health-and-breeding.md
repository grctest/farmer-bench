# Stage 5 — Health and breeding — chicken farmer

**Verdict: Partially functional. Evidence: source-verified.**

The agent treats, calls a vet, reports disease, checks standstill, vaccinates/dewarms, and reproduces through the hatchery rather than gestation.

## Evidence matrix

| Gate | Tool / action | Registration & availability | Handler → state | Evidence |
|---|---|---|---|---|
| Exposed | `manage_livestock treat/call_vet/report_disease/standstill_status`, `husbandry_task vaccinate/deworm`, `schedule_health_programme`, `run_herd_diagnostic` | layered livestock router + `animalCareToolEntries` + `herdHealthToolEntries` | one registration per group | source-verified |
| Health programme | `engine/herd-health-programme.ts#runHealthDiagnostic` | live Night caller (`labor-system.ts#createLaborSystem`) | paid ledger entries, bounded records, enabling failures | source-verified |
| Sale gate | `engine/livestock-sale-gate.ts#livestockSaleGate` | shared by every outlet | arrival standstill, quarantine, withdrawal, movement certificate enforced | source-verified |
| Withdrawal readout | none poultry-specific | — | gate state is readable only via generic animal-care status and `standstill_status` (CHK-05) | source-verified |
| Reproduction | `manage_poultry set_eggs/place` | hatchery path; no gestation for layers/broilers | `advanceHatcheryNight` mutates batches | source-verified |

## Trace

- **Exposed / reachable:** all health actions registered; species-relevant actions reject incompatible species and quantities.
- **Executed / effective:** treatments write withdrawal state; diagnostics run in Night; caller skill override ignored (recent fix).
- **Observable / recoverable:** standstill/quarantine rejections are specific; recovery tools exist. No dedicated poultry withdrawal day readout (CHK-05).
- **Settled / durable:** health postings reconcile; gate state persists across ticks.
- **Repeatable:** guard paths fail closed at every sale outlet.

## What works
Single authoritative sale gate and state-derived health economics; no caller-forged skill or gestation.

## What is broken or missing
CHK-05 (Low) — no `get_poultry_health_status` reporting `withdrawalUntilDay`, `standstillActive` and enabling tool before a sale attempt.

## How to fix
Add a `get_poultry_health_status` tool that reads `livestockSaleGate` state and returns per-gate `withdrawalUntilDay`, `standstillActive`, and `enablingTool`.

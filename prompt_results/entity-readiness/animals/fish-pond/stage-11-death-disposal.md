# Stage 11 — Death, disposal and disease failure

**Verdict: Mostly functional.** Mortalities reduce sellable stock and never become cash; water/drought failures are durable. Runtime not re-probed.

## Evidence matrix

| Claim | Exact source | Class |
|---|---|---|
| Nightly mortality reduces `fingerlings` | `src/farmbench/engine/animal-enterprises.ts:519-535` | source-verified |
| Disposal cost posted | `animal-enterprises.ts:553-566` | source-verified |
| Dead-fish sale refusal | `animal-enterprises.ts:985-998` | source-verified |
| Water/health floors create durable failure state | `animal-enterprises.ts:509-534` | source-verified |

## Full trace

- **Public tool / exact schema.** No caller mortality reset; `ration`/care/water are the only levers.
- **Handler / engine mutation.** Deaths removed from `fingerlings`, `survivalPct` reduced, disposal posted; harvest uses the reduced count.
- **Night caller.** `advanceAquacultureNight`.
- **State + invariants.** Non-negative integer counts; dead lots rejected at sale.
- **Observation / alert.** `POND_MORTALITY`/`POND_HEALTH_ALERT`.
- **Ledger / NAV.** No receivable for dead fish; disposal reduces cash.
- **Exact source symbols.** `advanceAquacultureNight` `animal-enterprises.ts:450`; `sellFish` `:973`.
- **Evidence class.** source-verified; no runtime probe.

## §3 specific checks

- Rollback: a harvest/sale after a mortality event uses the persisted reduced count (source-verified; runtime not probed).
- Disease failure is represented as health/survival decline, not a named pathogen model (FP-04, Low).

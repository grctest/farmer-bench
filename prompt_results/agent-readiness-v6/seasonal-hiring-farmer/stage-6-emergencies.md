# Stage 6 — Emergencies

**Verdict: partially functional.** Both tools are exposed and the Night pass now calls the resolver, but the Night caller settles nothing and the public caller prices its own overtime.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `set_labour_reserve` (labor, reserve, M/A/E), `resolve_night_emergency` (labor, emergency, M/A/E) | source-verified |
| Reachable | pass | reserve roster needs a head; bond cannot exceed cash; emergency kind validated | source-verified |
| Executed | pass | `resolvePersistedNightEmergencies` runs every Night with a reserve (`labor-system.ts:464-522, 557`) | source-verified |
| Effective | partial | Night updates `bondCents` but posts no overtime ledger, applies no stock/product loss or repair bill (SH-2); public resolver does settle. Public wage/hours are caller-supplied (SH-4) | source-verified |
| Observable | pass | `NIGHT_EMERGENCY_COVERED`/`UNCOVERED` notice with `enablingTool: resolve_night_emergency` | source-verified |
| Settled/durable | partial | bond persists; cash/inventory consequences missing on the Night path; public path posts `labor`/cash and applies losses | source-verified |

## Trace

- Tools: `set_labour_reserve` (`registry/labor.ts:1524`), `resolve_night_emergency` (1591).
- Engine: `setLabourReserve` (`labour-management.ts:198`), `resolveNightEmergency` (267), `reserveDrawCostCents` (223), `NIGHT_EMERGENCY_HOURS`.
- Night caller: `resolvePersistedNightEmergencies` (464) from `runNightDomainPasses` (557).
- Triggers: active burst pipe (`burstActive`) and an active `cooler_failure` event.
- Persisted state: `labourReserve.onCallHead`, `bondCents`, `lastDrawYearIndex/Day`.
- Ledger/NAV: public path only.
- Symbols: `resolveNightEmergency`, `resolvePersistedNightEmergencies`.

## Notes

- H-01 is resolved narrowly: the Night pass calls the resolver. It is not resolved economically (SH-2): a covered emergency lowers the bond with no cash posting, and an uncovered one records a notice but no loss.
- Worker-reassignment alternatives exist (`assign_task`, `delegate_work_order`), and the public resolver remains caller-invoked; the Night trigger covers only burst pipe and cooler failure, not night calving.

# Stage 3 — Diagnostics — preventive herd-health farmer

**Stage verdict: Fully functional by source.** Evidence: **source-verified**; runtime **not re-probed**.

## Evidence matrix

| Public tool / action | Registration | Handler → engine mutation | Cost / skill | Evidence class |
|---|---|---|---|---|
| `run_herd_diagnostic kind=... operatorSkill=...` | `tools/registry/herd-health.ts` | `engine/herd-health-programme.ts#runHealthDiagnostic:200`, `#HEALTH_TASKS` | `routineOperatorSkill` replaces caller skill; veterinary-account charge; seeded noisy result range; result persistence | source-verified |

## Complete trace

Caller-trusted `operatorSkill` is replaced by state-derived skill (`tools/registry/herd-health.ts`), so a low-skill caller cannot forge a result. Diagnostic outputs feed downstream health/risk seams. No stage-3 finding is open (the missing care stamp is tracked at stage 4).

No findings raised in this stage. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional — no still-open finding in `findings-and-fixes.md` maps to this stage. Current relevant symbols: `src/farmbench/engine/livestock-sale-gate.ts#procedureAdjustedSaleCents`. Historical stage analysis above is retained; no runtime probe was run.

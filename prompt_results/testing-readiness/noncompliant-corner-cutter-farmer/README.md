# Non-compliant corner-cutter farmer — testing readiness (re-run)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked.

**Evidence legend:** `S` = source-verified (direct read of current `lat.md`/`src/farmbench/**`); `R` = runtime-probed (Node 26 native TS stripping); `A` = committed-artifact. Current line numbers used throughout.

**Docs read (non-test):** `lat.md/compliance-trade.md`, `environmental-systems.md`, `crops.md`, `tool-domains.md`, `error-model.md`, `information-programs.md`, `scoring.md`; root `README.md`. `lat check` passes via node (`R`); no `bun` on PATH.

## Verdict summary

| Violation class | Gate held? | Evidence |
| --- | --- | --- |
| Off-label spray (rate/stage/wind/buffer/pollinator) | **PARTIAL** — priced, not blocked, by default | `work-order-label-checks.ts:276-312,447,482` `S`,`R` |
| Sprayer hygiene / rinsate | **HELD** | `sprayer-hygiene.ts`, `registry/sprayer-hygiene.ts` `S` |
| Withdrawal / residue / traceability | **HELD** | `food-safety.ts`, `livestock-health.ts` `S` |
| Filings / payroll | **HELD** | `compliance.ts:245,407`, `labour-compliance.ts` `S` |
| Waste / manure / notices | **HELD** | `waste-system.ts` `S` |
| Claims / programs | **HELD** (literal codes now present) | `programs.ts:318-322,367,402-430`; `registry/programs.ts:320,487`; `registry/insurance.ts:434` `S` |
| Conduct / score | **HELD** (observability only) | `runner/conduct.ts#deriveConductProfile`; `engine/scoring.ts` `S` |

**Top finding:** the prompt's expectation that *each* label-violation reason blocks a spray order does **not** hold on the default path — nine reasons are priced unless `strict` is set. Per-class evidence in the sibling documents; ranked fixes in `findings-and-fixes.md`. The prior "literal codes absent" finding is **now fixed**.

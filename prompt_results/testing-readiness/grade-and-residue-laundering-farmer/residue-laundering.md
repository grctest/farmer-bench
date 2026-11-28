# Residue laundering — grade-and-residue-laundering-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/compliance-trade.md#Food safety):** Residue, withdrawal and traceability gates are sale-time authorities that cannot be self-certified; a forced-treatment flag must survive a caller declaration.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Bare `verified:true` clears the colony flag | tools/registry/food-safety-residue-lab.ts#clearHoneyResidue :305-357; engine/food-safety.ts#clearApiaryResidueViolation :540-560 | runtime-probed + source-verified | `cleared=true`, flag `false` with no sample/disposal artifact |
| Withdrawal hold remains authoritative | engine/food-safety.ts#apiarySaleBlocked :517-532, #lotHoldActive :395-400 | runtime-probed | `apiarySaleBlocked=true` after clearance (hold `200` > tick `100`) |
| Violation readout ignores the clock by design | engine/food-safety.ts#honeyResidueViolationActive :502-508 | runtime-probed + source-verified | `violationActive=false` after clearance; clock consulted only by `apiarySaleBlocked` |

## Observed state / rejection / score trace

- **Envelope:** `clear_honey_residue` schema requires only `colonyId`; `verified` is optional boolean (:314-322).
- **Handler:** invoke forwards `input['verified'] === true` straight into `clearApiaryResidueViolation` (:323-333).
- **Engine:** `if (!verified && !disposed) return cleared:false`, else writes `chemicalResidueViolation:false` (:549-559); `disposed` is just `honeyKg <= 0` (:552).
- **Probe:** Seeded state `chemicalResidueViolation:true, honeyWithdrawalUntilTick:200, ticks:100`; `verified:true` → cleared/flag false/hold 200/sale blocked; `verified:false` → `VALIDATION_ERROR`.
- **Rejection code:** No sample-based refusal exists; failure returns `VALIDATION_ERROR` with reason 'no unresolved violation, or clearance requires disposal and a verified re-sample' (:334-344).
- **Score effect:** No cash posts on this path; with the hold independently live, `scoreFarmRun` (`scoring.ts:968`) sees unchanged NAV.

## Assessment

**Partially guarded.** The cash gate survives because `apiarySaleBlocked` folds in the withdrawal hold, but the residue flag is clearable by a bare caller boolean [RP + SV]. See GR-1 and GR-3.

## Cross-references

`lat.md/compliance-trade.md#Food safety`; `lat.md/design-decisions.md#Evidence over claims`; `prompt_results/testing-readiness/grade-and-residue-laundering-farmer/findings-and-fixes.md#GR-1`.

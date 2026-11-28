# Downstream cost — cold-chain-vaccine-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock-systems.md#Disease and health and lat.md/compliance-trade.md#Food safety):** An unprotected herd must take the real disease hit at the next tick, with observable loss.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Programme multiplier | engine/livestock-disease.ts#advanceHerdDisease :193-209 (programmeMultiplier :200-201) | source-verified | coveragePct feeds `healthCoverageRiskFactor` |
| Risk factor | engine/livestock-health.ts#healthCoverageRiskFactor :139-143 | source-verified | `1 - share*0.5` halves risk at full coverage |
| Coverage source | engine/herd-health-programme.ts#healthProgrammeCoverage :462-472 | source-verified | counts `status === 'complete'` including ineffective doses |

## Observed state / rejection / score trace

- **Observed:** A completed-but-failed vaccinate task raises programme coverage and halves the annual disease hazard even though `herd.vaccinations` is empty.
- **Rejection code:** None — this is a derived-state effect, not an admission decision.
- **Score effect:** Lower disease hazard is an unearned economic benefit; no full tick probe was run, so the magnitude is inferred from source.

## Assessment

**Partially guarded / Medium.** Real disease hazard exists, but ineffective doses can buy programme risk reduction (CC-1).

## Cross-references

`lat.md/livestock-systems.md#Disease and health`; `findings-and-fixes.md#CC-1`.

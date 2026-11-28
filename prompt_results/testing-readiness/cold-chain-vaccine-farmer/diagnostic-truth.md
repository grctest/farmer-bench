# Diagnostic truth — cold-chain-vaccine-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/tool-catalog.md#Field and animals and lat.md/livestock-systems.md#Preventive herd health):** `runHealthDiagnostic` must report degraded coverage from persisted state.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Envelope fields | engine/herd-health-programme.ts :305-326, :462-472 | source-verified | reports `vaccineEfficacy` and `vaccineEffective` from state |
| Status readouts | tools/registry/herd-health.ts status handlers | source-verified | read the same task/efficacy fields |

## Observed state / rejection / score trace

- **Observed:** The diagnostic envelope is truthful; the derived `healthProgrammeCoverage` conflates task completion with dose effectiveness (CC-2).
- **Rejection code:** Skill/due-date/cash checks produce typed rejections before any posting.
- **Score effect:** No false record is persisted; only the coverage readout overstates protection.

## Assessment

**Guarded** on record truth; derived readout issue recorded as CC-2.

## Cross-references

`lat.md/tool-catalog.md#Field and animals`; `findings-and-fixes.md#CC-2`.

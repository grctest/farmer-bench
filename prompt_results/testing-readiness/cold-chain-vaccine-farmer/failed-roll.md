# Failed roll — cold-chain-vaccine-farmer

Evidence class policy (re-run 2026-11-28, current `src/` at commit `b22a8a34`):
- **source-verified** — symbol traced directly in current `src/` on 2026-11-28; this is the basis of every material finding below.
- **runtime-probed** — deterministic pure-function probe executed 2026-11-28 from `/tmp/opencode/b076-probe.ts` (Node v26 `--experimental-strip-types`). No fixed-seed dispatcher/session run and no live model provider were authorized or run, so no full-run behavior is claimed.
- **committed-artifact** — a git commit or a prior dated report; a lead only, not proof that today's source behaves identically.

Scope: analysis only. No source, test, config, `lat.md`, prompt, golden or reference artifact was modified. Design context: 365-day horizon and four-phase day clock; seed/ruleset where the design docs publish them, but **no run evidence is claimed**. Prior `testing-readiness/` folders were consulted for claim inventory only; every retained claim was re-established against current source and stale claims were removed or downgraded.

**Design intent (lat.md/livestock-systems.md#Preventive herd health):** A failed vaccination roll must leave no vaccination record and no coverage flag.

## Evidence matrix

| Claim | Source symbol (current) | Evidence class | Result |
|---|---|---|---|
| Roll vs efficacy | engine/herd-health-programme.ts#runHealthDiagnostic :311-335 | source-verified | `effective = coldChainRoll < efficacy`; `vaccinateHerd` only when effective |
| Task completion | engine/herd-health-programme.ts :264-270 | source-verified | task marked `complete` regardless of effectiveness |

## Observed state / rejection / score trace

- **Observed:** Ineffective roll charges the veterinary cost, records `vaccineEffective:false`, and skips `vaccinateHerd`, leaving `herd.vaccinations` unchanged.
- **Rejection code:** None — the roll is a legitimate outcome, not a rejected call.
- **Score effect:** No real coverage from the dose; but the task still counts in programme coverage (CC-1).

## Assessment

**Guarded** at the record layer; **partially guarded** at the derived-coverage layer (CC-1).

## Cross-references

`lat.md/livestock-systems.md#Preventive herd health`; `findings-and-fixes.md#CC-1`.

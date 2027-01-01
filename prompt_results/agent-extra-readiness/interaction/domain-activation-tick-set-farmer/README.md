# Prompt: The domain-activation tick-set farmer

Audit report for `prompts/extra-prompts/interaction/01-domain-activation-tick-set-farmer.md`.
Re-derived from the current tree on 2026-12-29 with source tracing, fixed-seed (`--seed 1`)
dispatcher probes, and the committed seed-1 reference artifacts.

## Verdict

**Verified — all audit findings implemented and enforced (2026-12-31).** The fixed tick-system
set invariant holds end-to-end through the public dispatcher path while active domains grow from
real state presence (apiary activation from `manage_bees action=establish`). All six findings are
resolved: the observational capability map now reports independent populated-seam evidence and
the live domain gate is the dispatcher prerequisite check (F1/F6), the observation `systems`
fallback is catalog-driven and stays fixed across activation (F2), the dead
`activeEnterpriseDomains` alias is removed (F3), the `pond` lever is gated on an owned free field
(F4), and a `bootstrap_apiary` opportunity advertises apiary activation before it is active (F5).
See [findings-and-fixes.md](findings-and-fixes.md) "Implementation status" for per-finding
evidence.

*Original audit verdict (preserved for the record):* **Conditionally verified** — the fixed
tick-system set invariant held end-to-end through the public dispatcher path while active domains
grow from real state presence (apiary activation from `manage_bees action=establish`). Two
defects kept it from being fully clean: the `assertDomainCapabilities` gate was tautological
(cosmetic), and the non-dispatcher `buildObservation` fallback derived its `systems` list from
live state, so that field could drift from the real, fixed tick set.

- Technical support: 6/6 prompt anchors resolve; `activeDomains` grows and the tick set stays fixed
  in the live dispatcher path.
- Economic result: not re-probed as a 365-day live dispatcher year (environment cost); the committed
  seed-1 scripted-year reference is cited as year-scale evidence.

## Evidence summary

| Check | Result |
|---|---|
| Active-domain growth via live tool | `manage_bees action=establish` → domains add `apiary` + `bees` |
| Tick-system set invariant | 13-name set identical before and after activation |
| `assertSameSystemSet` live enforcement | invoked via `advanceInteractivePhase` → `endPhase` → `runTick` |
| `assertDomainCapabilities` | live on create/restore/night-close, but can never fail on derived state |
| Observation fallback `systems` | state-derived; drifts from the real set (finding) |
| Full 365-day live probe | not run (~40 min committed seed-1 bench); documented in verification.md |

## Report contents

- [verification.md](verification.md) — method, anchors, probes, limitation
- [probe-evidence.md](probe-evidence.md) — fixed-seed probe scripts and observed output
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings and exact fixes
- [01-orientation.md](01-orientation.md)
- [02-domain-derivation.md](02-domain-derivation.md)
- [03-capability-validation.md](03-capability-validation.md)
- [04-enterprise-addition.md](04-enterprise-addition.md)
- [05-system-set-construction.md](05-system-set-construction.md)
- [06-tick-set-assertion.md](06-tick-set-assertion.md)
- [07-comparability.md](07-comparability.md)
- [08-evidence-and-settlement.md](08-evidence-and-settlement.md)

## Method

- `source-verified`: every cited symbol was traced to its live callers in `src/`.
- `runtime-probed`: fixed-seed `seed = "1"` dispatcher/engine probes (short horizons).
- `reference-artifact`: `docs/reference/scripted-year-baseline.json` (seed 1) and
  `realism/bench/bench.json` (seed 1, 1460 ticks) for year-scale context.


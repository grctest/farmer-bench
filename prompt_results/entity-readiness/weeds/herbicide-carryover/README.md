# FarmBench individual-entity audit — `herbicide-carryover`

**Target.** One entity: `herbicide carryover` (a soil residue written by a labelled spray, decaying by organic matter). Scope excludes crops, sprayers and weather except where a carryover action directly depends on them.

**Bottom line.** The residue is written on spray completion, exposed raw in `get_field_status`, decayed every agronomy tick and priced into planting fitness and yield. But the decay caller passes no `days` argument while agronomy runs four ticks/day, so residue clears about four times faster than the stated daily rate, and no planting-decision gate consumes the residue — the plant-back gate is a separate label interval.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame only, not a runtime result). Ruleset `standard`; `realism_v1` seams labelled separately. Opening: canonical standard opening. Horizon: 365 days / 1 crop year; second season assessed analytically.
- Source-first: all findings re-derived from current `src/farmbench` by direct grep/read. Design docs: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. `plans/` and `deferred/` were not used for status.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior packs consulted for document structure only).
- No `bun test`, full check chain, dispatcher probe or live provider was run. No runtime success is claimed.

## Verdicts

- **Overall: Partially functional.** Write, decay, exposure and yield settlement are wired; the decay cadence and the missing planting gate are material gaps.
- **Technical support: partial.** `decayHerbicideCarryover` is live in `agronomy.ts` but invoked 4×/day with `days` defaulting to 1; carryover never gates planting.
- **Economic results: not verifiable (source-only).** No carryover-specific counterfactual in the committed reference artifact.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and state | [stage-01-identity-state.md](stage-01-identity-state.md) | optional field seam, raw status readout, scattered literal default |
| 2 Dynamics and live callers | [stage-02-dynamics-live-callers.md](stage-02-dynamics-live-callers.md) | decay live but 4 ticks/day with no `days` scaling |
| 3 Advisory separation | [stage-03-advisory-separation.md](stage-03-advisory-separation.md) | live decay exists; no planting-decision gate consumes residue |
| 4 Control decision and economics | [stage-04-control-economics.md](stage-04-control-economics.md) | spray writes residue; shared weed ladder pricing has gaps |
| 5 Cross-season persistence | [stage-05-cross-season-persistence.md](stage-05-cross-season-persistence.md) | residue survives tick/phase/year and changes next-year fitness |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status exposes residue; observation and scouting do not |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific spray gates; threshold gate bypassable |
| 8 Profit, invariants and repeatability | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | two live yield seats; no invariant bound or NAV bucket |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes, execution limits and non-claims.

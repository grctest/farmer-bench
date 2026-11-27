# FarmBench individual-entity audit — `weed-seedbank`

**Target.** One entity: the soil `weed seedbank` (0–1 pressure that grows on escapes, falls on control and is suppressed by cover). Scope excludes crops, sprayers and weather except where a weed action directly depends on them.

**Bottom line.** The live nightly loop exists — `advanceWeedSeedbank` is called from `agronomy.ts` and its value reaches crop quality, yield and settlement — but the published multi-season projection `projectWeedSeedbank` has no production caller, the published herbicide ladder tier is never charged by a weed work order, and the agent sees only a binned stage band plus a noisy scout reading.

## Persona / evidence policy

- Fixed seed **1001** (analytical frame only, not a runtime result). Ruleset `standard`; `realism_v1` seams labelled separately. Opening: canonical standard opening. Horizon: 365 days / 1 crop year; a second season was assessed analytically for persistence only.
- Source-first: all findings re-derived from current `src/farmbench` by direct grep/read before status conclusions. Design docs: all non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`. `plans/` and `deferred/` were not used for status.
- Labels: **source-verified**, **committed-artifact**, **runtime-probed** (none), **historical** (prior packs consulted for document structure only, never for status).
- No `bun test`, full check chain, dispatcher probe or live provider was run. No runtime success is claimed.

## Verdicts

- **Overall: Partially functional.** Live dynamics, tool exposure, gates, persistence and quality settlement are wired; the advisory projection and the full ladder economics are not.
- **Technical support: partial.** `advanceWeedSeedbank` runs 4×/day on managed fields and its value reaches `fieldPestQuality` and `soilMemoryYieldFactor`; `projectWeedSeedbank` is dead outside tests and the 2,800¢/ac herbicide tier is not a weed-order charge.
- **Economic results: not verifiable (source-only).** No seedbank-specific counterfactual in the committed reference artifact; generic reference profit does not establish this entity's profitability.

## Stage index

| Stage | Document | Bottom line |
|---|---|---|
| 1 Identity and state | [stage-01-identity-state.md](stage-01-identity-state.md) | optional field seam, exposed raw in status, binned in observation |
| 2 Dynamics and live callers | [stage-02-dynamics-live-callers.md](stage-02-dynamics-live-callers.md) | `advanceWeedSeedbank` live; 4 ticks/day with `days=1/4` |
| 3 Advisory separation | [stage-03-advisory-separation.md](stage-03-advisory-separation.md) | `projectWeedSeedbank` has zero production callers |
| 4 Control decision and economics | [stage-04-control-economics.md](stage-04-control-economics.md) | ladder decision live at completion; herbicide tier not charged |
| 5 Cross-season persistence | [stage-05-cross-season-persistence.md](stage-05-cross-season-persistence.md) | fields persist across tick/phase/year; consequence reaches yield |
| 6 Observation and alerts | [stage-06-observation-alerts.md](stage-06-observation-alerts.md) | status + scout + observation view; no dedicated alert |
| 7 Failure modes and recovery | [stage-07-failure-recovery.md](stage-07-failure-recovery.md) | specific rejection codes and enabling tools; some paths bypassable |
| 8 Profit, invariants and repeatability | [stage-08-profit-invariants-repeatability.md](stage-08-profit-invariants-repeatability.md) | quality/yield settlement live; no field-bound invariant; economics unverifiable |

- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes and positive/negative regressions.
- [verification.md](verification.md) — symbol grep table, evidence classes, execution limits and non-claims.

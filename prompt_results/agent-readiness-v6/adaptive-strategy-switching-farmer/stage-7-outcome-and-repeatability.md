# Stage 7 — Outcome and repeatability

Stage verdict: **Not verifiable**. Evidence: **source-verified** (no runtime probe).

## Scope

Verify plan variance, mixed-domain invariants, cash/NAV and a second pivot or equivalent season path through day 365; a changed plan record is not proof that the new enterprise ran or that the year is profitable.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | source supports plan/variance reads and pivot tools. | source-verified |
| Reachable | Pivot tools gated on real state. | source-verified |
| Executed | Handlers mutate state; Night systems run. | source-verified |
| Effective | New domains advance in canonical slots; `scoreFarmRun` consumes persisted truth. | source-verified |
| Observable/recoverable | Plan variance and opportunities observable. | source-verified |
| Settled/durable | `assertStateInvariants` across mixed domains; NAV buckets. | source-verified |
| Repeatable/economical | Second pivot proposed but not re-probed; switch costs not measured. | source-verified |

## Complete trace

- **Public tool / action and schema:** `get_farm_plan_variance`, pivot tools, `get_nav_breakdown`.
- **Registration and availability predicate:** Domain prerequisites.
- **Handler:** Pivot handlers mutate state; variance read derives from latest plan.
- **Engine mutation:** New domains advance; `createSession` keeps canonical system set static.
- **Scheduler / Night caller:** Canonical `runTick`; species-chore and opportunity Night passes.
- **Persisted state and invariants:** `assertStateInvariants` and split-seam invariants.
- **Observation / alert:** `buildObservation` publishes rotated opportunities with prerequisites.
- **Ledger / NAV / settlement:** Automation, sensor and water-right NAV buckets in `scoreFarmRun`.

Exact source symbols: src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/state/nav.ts#assessNavAcrossStates; src/farmbench/engine/state/invariants.ts#assertStateInvariants; src/farmbench/engine/farm-plan.ts#farmPlanVariance.

## Positive path

Run two pivots; assert plan variance, mixed-domain invariants and combined NAV reconcile with no duplicate posting.

## Negative / guard path

Attempt an exit that orphans lots (F15-02); assert settlement or specific rejection with unchanged cash.

## Findings raised in this stage

None; economic viability not verifiable from source alone. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; no switch-cost margin measured. Runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).

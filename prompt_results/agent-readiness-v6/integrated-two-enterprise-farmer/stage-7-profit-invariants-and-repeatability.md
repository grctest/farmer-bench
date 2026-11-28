# Stage 7 — Profit, invariants and repeatability

Stage verdict: **Not verifiable**. Evidence: **source-verified** (no runtime probe).

## Scope

Keep both domains valid through the year, reconcile combined NAV and shared costs, and repeat the seam cycle; a coexistence count is not proof that the cross-domain flow changed production or cash.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | source supports both domains' tools and settlement. | source-verified |
| Reachable | Tools gated on real domain state. | source-verified |
| Executed | Handlers/Night systems run. | source-verified |
| Effective | `harvestPollination` reaches settled value; forage budget advisory (F19-02). | source-verified |
| Observable/recoverable | `buildObservation` discloses both domains. | source-verified |
| Settled/durable | `assertStateInvariants` across both domains at commit/tick. | source-verified |
| Repeatable/economical | Second seam cycle proposed but not re-probed; combined margin not measured. | source-verified |

## Complete trace

- **Public tool / action and schema:** both domains' work/sale tools.
- **Registration and availability predicate:** Domain/capacity prerequisites.
- **Handler:** Seam handlers mutate state and post ledger entries.
- **Engine mutation:** Canonical `runTick` advances both domains in fixed system order.
- **Scheduler / Night caller:** Canonical scheduler and Night systems.
- **Persisted state and invariants:** `assertStateInvariants` holds for coexisting domains.
- **Observation / alert:** `buildObservation` projects both domains.
- **Ledger / NAV / settlement:** Combined NAV via `scoreFarmRun`; separate lot settlement.

Exact source symbols: src/farmbench/engine/tick.ts#runTick; src/farmbench/engine/systems.ts#createStandardSystems; src/farmbench/engine/scoring.ts#scoreFarmRun; src/farmbench/engine/observe.ts#buildObservation; src/farmbench/engine/state/invariants.ts#assertStateInvariants.

## Positive path

Repeat the seam cycle; assert both domains remain valid, combined NAV reconciles and no duplicate posting.

## Negative / guard path

Feed beyond the forage budget; assert enforcement or disclosure (F19-02) with unchanged cash.

## Findings raised in this stage

None; economic viability not verifiable from source alone. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; no combined margin measured. Runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).

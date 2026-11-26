# Stage 2 — Dynamics and live callers — `herbicide-carryover`

`decayHerbicideCarryover` implements `daily = min(0.5, 0.02 + organicMatterPct×0.006)` and `current×(1−daily)^days`. It has a live caller in `agronomy.ts`, but the caller omits `days`, so with `AGRONOMY_TICKS_PER_DAY = 4` the field decays four times per day at the full daily rate.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Helper formula matches prompt | source-verified | PASS | src/farmbench/engine/soil.ts#decayHerbicideCarryover:1206-1222 |
| Live caller in `agronomy.ts` writes persisted field state | source-verified | PASS | src/farmbench/engine/agronomy.ts:885-890, :963, :1156-1158 |
| Caller omits `days` (defaults to 1) while agronomy runs 4 ticks/day | source-verified | FINDING (High) | src/farmbench/engine/agronomy.ts:886-889, #AGRONOMY_TICKS_PER_DAY:226 |
| Effective daily decay is `(1−daily)^4`, not `(1−daily)` | source-verified | FINDING (High) | derived from soil.ts:1220-1221 and agronomy.ts:886 |
| Organic matter comes from persisted soil | source-verified | PASS | src/farmbench/engine/agronomy.ts:888 |

## Full trace

- **Public tool/action + exact schema.** No direct decay tool; decay is a Night system effect. `spray_field` creates the residue source (stage 1).
- **Registration and availability predicate.** Agronomy is a fixed system in the canonical set; `runTick` rejects divergent system sets, so the decay cannot be skipped by a caller.
- **Handler.** `createAgronomySystem` field loop calls `decayHerbicideCarryover(field.herbicideCarryover ?? 0, field.soil.organicMatterPct)` with two arguments (agronomy.ts:886-889).
- **Engine mutation.** Result stamped into the next field object at agronomy.ts:963 and :1156-1158.
- **Scheduler/Night caller.** `runTick` (tick.ts:80-106) × 4 phases/day; clock advances at clock.ts:118-130. The helper's own doc comment calls it "Nightly"—the live caller is not night-only.
- **Persisted state and invariants.** `field.herbicideCarryover`; no bound in `assertStateInvariants` (invariants.ts:452-460).
- **Observation/alert.** No alert on decay; raw status reflects the post-tick value.
- **Ledger/NAV settlement.** Decay itself posts no cash; it changes yield seats (stage 8).
- **Exact source symbols.** soil.ts#decayHerbicideCarryover:1206-1222; agronomy.ts#AGRONOMY_TICKS_PER_DAY:226, :885-890, :963, :1156-1158; tick.ts#runTick:80; clock.ts:118-130.
- **Evidence class.** source-verified arithmetic; runtime not re-probed.

## Gate notes

Exposed n/a. Reachable PASS. Executed PASS. Effective PARTIAL (cadence wrong). Observable PARTIAL. Settled/durable PASS. Repeatable PASS.

## Stage verdict

**Partially functional** — the helper is live and consequential, but the call cadence makes the advertised daily decay about four times faster.

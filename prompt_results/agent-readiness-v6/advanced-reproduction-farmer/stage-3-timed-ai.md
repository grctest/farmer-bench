# Stage 3 — Timed AI

Verdict: **partially functional**
Evidence: source-verified.

## Question
Does Night resolve the recorded AI date with conception probability, weather, efficacy, a seeded draw and a breeding-state mutation?

## Trace

| Element | Value |
|---|---|
| Night caller | `src/farmbench/engine/labor-system.ts:532` → `advanceReproductionNight(next, clock, seed)` |
| Engine | `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` (line 232), `src/farmbench/engine/livestock-genetics.ts#syncProtocolConception` (line 877), `#syncProtocolSireSelection` (line 893), `src/farmbench/engine/livestock-ration.ts#conceptionProbability` |
| Date resolution | `now >= aiOrdinal` using the rolled `aiYearIndex`/`aiDay`, so a protocol can resolve in the next crop year |
| Chance | `syncProtocolConception({ args: {}, tMaxC, ...(insemination ? { insemination } : {}) }).probability × profile.efficacy`, seeded draw on `breeding.conception` keyed by herd/aiDay |
| Outcome | protocol marked `completed`, `succeeded`; on success and open breeding, `breeding = { status: 'bred', daysBred: 0, species }` |
| Persisted state | protocols, breeding
| Observation/alert | pending/overdue alerts (stage 5)
| Ledger/NAV | no posting at resolution
| Invariant | `assertLivestock`
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass; Settled pass; Repeatable pass.

## Gap (AR-1)
The Night caller passes no `insemination` argument, so `syncProtocolSireSelection` is always called with empty args and defaults the sire/semen. A herd manager cannot choose the sire, semen SKU or nitrogen tank level for timed AI even though `syncProtocolConception` accepts them. The genetics helper is therefore advisory-only on the live path.

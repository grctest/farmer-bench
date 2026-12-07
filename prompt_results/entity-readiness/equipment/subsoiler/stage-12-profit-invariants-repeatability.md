# Stage 12 — Profit, invariants and repeatability

**Stage question:** Does a fixed-seed 365-day year reconcile high-draft diesel, maintenance, repairs and lay-up against measured compaction relief and crop response, do condition/compaction/drainage persist, and do invariants/tick/ledger hold?

**Evidence base:** source-verified wiring; economic reconciliation **not performed**.

## Gate verdicts

| Gate | Verdict | Evidence class |
|---|---|---|
| Exposed | Pass | source-verified |
| Reachable | Pass | source-verified |
| Executed | Pass | source-verified |
| Effective | Pass | source-verified |
| Observable & recoverable | Pass | source-verified |
| Settled & durable | Pass | source-verified |
| Repeatable & economical | **Not verifiable** | not re-probed |

## Evidence matrix

| Claim | Location | Evidence class | Verdict |
|---|---|---|---|
| Night tick runs machinery | `engine/tick.ts:87` | source-verified | true |
| Ledger single cash mutation | `engine/ledger.ts:147` | source-verified | true |
| Invariants on post-invoke state | `engine/state/invariants.ts:117` | source-verified | true |
| NAV includes machinery | `engine/scoring.ts:574` | source-verified | true |
| Deep state persists | `engine/state/field-state.ts:97-99` | source-verified | true |

## Trace

`runTick` -> machinery Night pass -> ledger -> `assertStateInvariants` -> `scoreFarmRun` (deep compaction/rooting in soil quality) -> snapshot -> next year.

## Specifics and gaps

- **Economic: not verified.** The high-draft fuel uplift and the modest default relief make the benefit/cost balance seed-dependent; no claim is made.
- **Technical:** settlement and persistence seams are wired; no double-post found in source.

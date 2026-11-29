# Stage 4 — Compounding (dead-stock farmer)

**Stage verdict: Partially functional.** Night compounding runs on a live caller with balanced postings and ruleset neutrality, but is gated and undisclosed (DS-03).

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| Night compounding implementation | `advanceDisposalCompounding` `engine/livestock-husbandry.ts:1490` | source-verified | pass |
| Live Night caller | `disposalCompoundingNight` `engine/finance/lifecycle-night.ts:47` → `engine/finance-system.ts:136` | source-verified | pass |
| realism_v1 / hidden-seam gate | `livestock-husbandry.ts:1496-1497` | source-verified | DS-03 |
| Cap, neighbour complaints, outbreak probability | `DISPOSAL_COMPOUND_CAP_CENTS:1407`, `DISPOSAL_COMPOUND_PATHOGEN:1413`, `disposalCompoundCharge:1464` | source-verified | pass |
| Cash clamping / balanced postings | `engine/ledger.ts#postLedgerEntry:141` | source-verified | pass |
| Isolated RNG stream | `core/rng.ts#RNG_STREAMS` (`disposal.avian`) | source-verified | pass |
| Standard-ruleset neutrality | gate condition `:1496-1497` | source-verified | pass |

## Complete trace

- **Public tools:** none directly; compounding is a Night consequence of missed deadlines, disclosed (incompletely) through `get_observation`.
- **Registration / availability:** n/a (engine pass).
- **Handler → engine:** `disposalClock:1334` → `staleDisposalClock:1425` → `disposalCompoundCharge:1464` → `advanceDisposalCompounding:1490`.
- **Scheduler / Night caller:** `createFinanceSystem` (`finance-system.ts`) calls `disposalCompoundingNight:47` at `:136`; `runTick` (`engine/tick.ts`) assembles the system set.
- **Persisted state / invariants:** compounding counters bounded by cap; notices unique; `assertStateInvariants:115`.
- **Observation / alert:** deadline visible, gate invisible (DS-03).
- **Ledger / NAV:** capped Night fine posts once; cash clamped; `postLedgerEntry:141`.
- **Repeatability:** standard run economically neutral by construction; realism_v1 charges bounded by cap.

No new finding beyond DS-03 (tracked from stage 2).

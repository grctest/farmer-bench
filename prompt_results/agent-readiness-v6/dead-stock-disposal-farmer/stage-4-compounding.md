# Stage 4 — Compounding

Verdict: **fully functional**
Evidence: source-verified.

## Question
Do Night fines, cap, neighbour complaints, outbreak probability, cash clamping and ruleset behaviour work as documented?

## Trace

| Element | Value |
|---|---|
| Engine | `src/farmbench/engine/livestock-husbandry.ts#advanceDisposalCompounding` (line 1658), `#disposalCompoundCharge` (1631), `#DISPOSAL_COMPOUND_CAP_CENTS` (30,000, line 1520), `#DISPOSAL_COMPOUND_PATHOGEN` (`enteric`, line 1526) |
| Night caller | `src/farmbench/engine/finance/lifecycle-night.ts#disposalCompoundingNight` (line 42) called by `src/farmbench/engine/finance-system.ts#createFinanceSystem` (line 176), inside `runTick` order |
| Stream | `disposal.avian` declared in `src/farmbench/core/rng.ts#RNG_STREAMS` |
| Gate | `enableDisposalCompounding` run flag on `ExtendedSystemsState`; when off, only the preview and the flat dispose path run |
| Double-post guard | persisted `disposalCompoundedMovementIds` single-writer set |
| Persisted state | compounded movement ids, notices |
| Ledger/NAV | balanced charge entries, capped
| Invariant | livestock/finance invariants
| Evidence class | source-verified |

## Gates
Exposed pass; Reachable pass; Executed pass; Effective pass; Observable pass (preview + notices); Settled pass (cap and once-key); Repeatable pass across Night re-runs.

## Note
`advanceDisposalCompounding` reads no ruleset; the "realism-gated inside" doc comment is stale (DS-03 not reproduced). The actual gate is the run flag.

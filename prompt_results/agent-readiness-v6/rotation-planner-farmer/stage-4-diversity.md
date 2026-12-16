# Stage 4 — Diversity

**Verdict: partially functional.** The index exists and is bounded, but nothing in the engine consumes it.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | partial | `rotationDiversityAdvisory` is exported through the public engine barrel, but no tool calls it | source-verified |
| Reachable | pass | pure function over history | source-verified |
| Executed | pass | `rotationDiversityIndex` (`field-history.ts:214`) = `(distinct-1)/(n-1)` clamped 0..1 | source-verified |
| Effective | fail | no caller in production code: diversity does not change quality, yield, price or acceptance | source-verified |
| Observable | partial | advisory struct only through the barrel | source-verified |
| Settled | n/a | nothing settles | source-verified |

## Trace

- Engine: `rotationDiversityIndex` (214), `rotationDiversityAdvisory` (235).
- Callers: none in `src/farmbench` besides the public barrel re-export (`public/engine.ts:778`, `public/engine-production.ts:8`); the scripted driver names a `rotationDiversityIndex` proxy label (`runner/lifecycle-drivers-environmental.ts:1740`), which is not an engine consumer.
- Persisted state: history only.
- Ledger/NAV: none.

## Notes

RP-2: monoculture versus a multi-field diverse rotation is indistinguishable in engine outcomes except through the interval/consecutive penalties that history already encodes. The persona's "maximise diversity" edge is a display metric, not a mechanic.

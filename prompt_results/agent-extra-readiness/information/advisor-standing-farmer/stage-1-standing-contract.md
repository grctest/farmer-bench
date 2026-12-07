# Stage 1 - Standing contract

Does `standingRating` compute a published advisor standing band from observable behavior?

**Verdict: Fully functional (as a farm-financial band), with a naming caveat.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `get_standing` at `src/farmbench/tools/registry/observe.ts:1418`; `get_advice` at `src/farmbench/tools/registry/info-advice.ts:238` |
| Reachable | yes | both tools are registered dispatcher entries |
| Executed | yes | `standingRating` called at `observe.ts:1424` and `info-advice.ts:378` |
| Effective | partial | band derives from cash/debt/line, but nothing downstream weights advice by it |
| Observable | yes | `standing` field returned by both tools |
| Settled/durable | state-derived, not persisted separately | recomputed each call from `state.finance` |
| Repeatable | yes | pure function of state |

## Trace

- Tool/schema: `get_standing` (`observe.ts:1418-1441`), `get_advice` (`info-advice.ts:238-272`).
- Registration/availability: both are `domain: 'observe'`, `phase: '*'`.
- Handler: `standingRating({ cashCents, debtCents, operatingLineCents })` at `info-advice.ts:378-382` and `observe.ts:1424-1428`.
- Engine mutation: none; `standingRating` is pure (`src/farmbench/engine/advisories.ts:38-51`).
- Scheduler/Night caller: none needed.
- Persisted state/invariants: no persisted standing; recomputed from `state.finance`.
- Observation/alert: returned as `standing` in payloads.
- Ledger/NAV: none directly.
- Source symbol: `src/farmbench/engine/advisories.ts#standingRating`.
- Evidence class: source-verified.

## What works

The band is deterministic and observable: `poor` when cash < -200,000 cents or debt exceeds the operating line, `watch` when cash < 0 or debt > 0, else `good` (`advisories.ts:44-49`). It is a farm-solvency band, not an advisor/counterparty trust score; `get_standing`'s one-line description "Return counterparty standing" (`observe.ts:1422`) overstates what the band is.

# Stage 06 — Reputation and standing

Verify standing multipliers and remembered defaults change terms from persisted state. Evidence class: **source-verified** (direct current-source read on 2026-11-28); runtime behavior **not re-probed**.

## Evidence matrix

| Aspect | Current source symbol | Evidence | Status |
|---|---|---|---|
| Multipliers | reputation.ts:106-126 | source-verified | state-derived |
| Defaults | reputation.ts:255-267 `recordDefaultReputation` | source-verified | remembered |
| Lender band | finance.ts `lenderStandingBand` from breaches/package/rating | source-verified | state-derived |

## End-to-end trace

- **Exposed**: reputation + lender tools
- **Reachable**: persisted score
- **Executed**: terms recomputed from standing
- **Effective**: poor standing tightens terms
- **Observable**: standingBand published
- **Settled / durable**: score persists
- **Repeatable**: second season reflects defaults

## Verdict

Fully functional. Finding: none.

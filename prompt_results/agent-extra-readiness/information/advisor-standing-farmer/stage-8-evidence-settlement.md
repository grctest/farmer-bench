# Stage 8 - Evidence and settlement

Does the standing band change cash or state through advice, or is it display-only?

**Verdict: Not functional (display-only).**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes | `standingEffect: 'none'` |
| Reachable | yes | payload |
| Executed | yes | payload emitted |
| Effective | **no** | no ledger/NAV/state mutation from standing |
| Observable | yes | `standingEffect` field |
| Settled/durable | no | nothing settles |
| Repeatable | yes | deterministic |

## Trace

- `get_advice` publishes `standingEffect: 'none'` at `src/farmbench/tools/registry/info-advice.ts:401` and `:744`.
- Paid advice charges cash for the read itself (`visitCostCents`, `info-advice.ts:445-496`), but that cost is independent of standing.
- `get_standing` performs no mutation (`observe.ts:1423-1441`).
- `standingRating` is pure (`advisories.ts:38-51`); there is no call from standing into the ledger or work-order settlement.
- Ledger/NAV: no advisor standing entry.
- Evidence class: source-verified.

## What works

The direction that does work is cash/debt -> band. The lens asks for band -> advice -> decision -> cash; that reverse chain does not exist. Buying advice is explicitly standing-neutral, which is by design for counterparty reputation but leaves the advisor band with no economic consequence (finding AS-1).

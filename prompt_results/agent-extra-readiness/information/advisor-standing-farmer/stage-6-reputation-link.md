# Stage 6 - Reputation link

Does advisor standing feed a live price/trust effect analogous to `reputationPriceMultiplier`?

**Verdict: Not functional.**

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | yes, separately | `get_standing` returns `reputation` report (`observe.ts:1437`) |
| Reachable | yes | counterparty reputation is state-backed |
| Executed | yes for reputation | `reputationPriceMultiplier` at `src/farmbench/engine/reputation.ts:109` |
| Effective | yes for reputation, **no link from advisor standing** | `market-sale-paths.ts:621` uses the multiplier; nothing reads `standingRating` for it |
| Observable | yes | reputation report bands |
| Settled/durable | reputation persisted; advisor standing not | `reputation.ts` graph in state |
| Repeatable | yes | deterministic |

## Trace

- Live price path: `price * reputationPriceMultiplier(input.counterpartyScore)` at `src/farmbench/engine/market-sale-paths.ts:621`; also `src/farmbench/engine/buyer-standing.ts:83,131`.
- Advisor standing: `standingRating` is only read by `get_advice` and `get_standing` (`info-advice.ts:378`, `observe.ts:1424`).
- No data flow connects the two: `standingRating` takes only `cashCents`, `debtCents`, `operatingLineCents` (`advisories.ts:38-42`), and no reputation function imports it.
- Docs: `lat.md/community-welfare.md:39-45` describes counterparty reputation as earned through sale behavior; the advisor band is financial, not counterparty trust.
- Evidence class: source-verified.

## What is broken

The two "standing" concepts are disjoint. A high advisor band earns no better input price, terms or access, so the promised trust signal does not exist (finding AS-3).

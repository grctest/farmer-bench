# Spot-sale anti-mint — agent-readiness audit

Lens: caller-supplied prices are rejected and the engine quote rules, so no path may mint cash.
Persona: an AI agent running one fixed-seed 365-day season through the public tool surface (no live
model provider).

**Verdict: READY.** The spot and livestock-product sale paths refuse caller price marks, settle from
a state-derived quote, consume a real lot and post a balanced ledger entry; friction is deducted, not
minted. Only minor dead/defensive-code findings remain.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Lot, grade and bid readouts before sale. |
| 2 | Tool exposure | [02-tool-exposure.md](02-tool-exposure.md) | `sell_spot` is registered and routed. |
| 3 | Parameter rejection | [03-parameter-rejection.md](03-parameter-rejection.md) | Price args are ignored/refused. |
| 4 | Engine quote | [04-engine-quote.md](04-engine-quote.md) | `sellSpotLot` settles the canonical quote. |
| 5 | Friction | [05-friction.md](05-friction.md) | Spread+fee+slippage post to cash. |
| 6 | Livestock aliases | [06-livestock-aliases.md](06-livestock-aliases.md) | `PRODUCT_PRICE_ARGS` rejects, not bypasses. |
| 7 | No-mint invariant | [07-no-mint-invariant.md](07-no-mint-invariant.md) | Cash always has a matching asset/ledger leg. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Cash lands in-season and in NAV. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none; no targeted test was indispensable);
**historical** = CHANGELOG/lat.md past change.

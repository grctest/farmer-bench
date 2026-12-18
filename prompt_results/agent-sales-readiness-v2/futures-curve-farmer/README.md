# Futures curve farmer - agent-readiness audit

Lens: every futures entry quotes an expiry-specific term structure, and carry
value must still reach a realized sale. Persona: an AI agent running one
fixed-seed (`--seed 1`) 365-day season through the public tool surface, reading
the curve, comparing near and deferred contracts, and rolling a carry position.
No live model provider was invoked and no heavy run was executed in this audit;
every finding rests on source with a live-caller chain or on the committed
seed-1 reference artifact.

**Verdict: READY-WITH-GAPS.** The curve itself is real: `buy_futures` prices
the expiry-specific `futuresQuoteCents` (seasonal ratio plus 0.6 bps/day carry),
`FuturesPosition` stores `expiryDay`/`expiryYearIndex`, the nightly mark and
`close_position` use the same formula, and expiry settles through a balanced
cash/AP posting. The gaps are in identity, risk and evidence: count-based
position ids can duplicate or recycle after a same-day close-and-reopen
(suppressing once-keyed fees and risking duplicate Night notices), a margin
call is never cleared by recovery, open unrealized P&L never reaches NAV, and
`roll_futures` reports an inverted spread while charging one fee side.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Curve is tool-only for agents; rows omit the contract year. |
| 2 | Entry price | [02-entry-price.md](02-entry-price.md) | `buy_futures` prices the expiry quote; default expiry is today. |
| 3 | Position fields | [03-position-fields.md](03-position-fields.md) | Expiry is stored and read everywhere; no invariant guards positions. |
| 4 | Deferred quote | [04-deferred-quote.md](04-deferred-quote.md) | Seasonal ratio plus carry makes deferred differ from near. |
| 5 | Fee bands | [05-fee-bands.md](05-fee-bands.md) | `CONTRACT_FEE_BANDS` is forward-only; exchange fee is the futures fee. |
| 6 | Roll and carry | [06-roll-and-carry.md](06-roll-and-carry.md) | Roll exists; carry is real; roll reporting and fee are wrong. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | No caller curve price settles. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Real cash settlement; no held-carry artifact; NAV ignores open P&L. |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked findings
(FC-01 High; FC-02 through FC-04 Medium; FC-05 through FC-12 Low).

## Where the design actually lives

The audit prompt points at `lat.md/validity.md` for expiry probing and
`lat.md/catalog-domains.md` for contract fee bands, but in this checkout the
futures term structure is documented in `lat.md/events-markets.md#Contracts and
futures`, and `CONTRACT_FEE_BANDS` is documented in
`lat.md/marketing-channels.md#Forward contracts and collections` and
`lat.md/finance.md` (it is explicitly forward-family-only). `validity.md` has no
futures-specific probe, and `catalog-domains.md` never mentions the fee bands -
which is itself part of the evidence gap recorded as FC-05, FC-10 and FC-12.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed
reference output of a seed-1 dispatcher run (`docs/reference/scripted-year-baseline.json`);
**runtime-probed** = executed here (none); **historical** = not used.

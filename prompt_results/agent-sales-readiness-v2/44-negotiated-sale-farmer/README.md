# Negotiated sale farmer - agent-readiness audit

Lens: **hidden reservation price, geometric concessions and a hard band on the agreed price**.
Persona: an AI agent playing one fixed-seed 365-day season through the public tool surface, running a
negotiation-led farm. No live model provider was invoked.

**Verdict: PARTIAL.** The core loop is real: `open_negotiation` -> `make_negotiation_offer` ->
`settle_negotiated_sale` is registered, dispatched and settleable; the hidden reservation is seeded
from run seed + session + day and never returned; the agreed price is the accepted farmer offer; and
the settlement band is enforced before cash moves. But the settlement handler bypasses several
authorities every other grain outlet enforces (lien release, lot hold/quarantine, grade-adjusted
quote), the concession schedule barely moves inside a session, and the only committed
counterfactual for this persona is a synthetic `sell_spot` price proxy, not the negotiation tools.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Session facts + band are exposed; reservation is redacted; no negotiation slice in observation. |
| 2 | Reservation | [02-reservation.md](02-reservation.md) | Seed + relationship + day-derived noise, no caller input (probe: 558 at seed 1 / day 1). |
| 3 | Concessions | [03-concessions.md](03-concessions.md) | Geometric in form, effectively flat within 4 rounds (probe: 493 -> 495 over 5 rounds). |
| 4 | Offers | [04-offers.md](04-offers.md) | Offers persist through the dispatcher; no quantity/unit validation, duplicate ids fail opaquely. |
| 5 | Agreed price | [05-agreed-price.md](05-agreed-price.md) | Agreed price is the accepted farmer offer, not an engine quote; sample grade settles at the mark. |
| 6 | Hard band | [06-hard-band.md](06-hard-band.md) | Band blocks out-of-band agreed prices (probe: [250, 1000] at mark 500); anchored to the raw mark. |
| 7 | Settlement | [07-settlement.md](07-settlement.md) | Real cash + buyer standing (probe: +12,000c), but lien/hold/grade gates are skipped. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Not cosmetic, but the persona lens is a proxy; no end-to-end negotiation artifact. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## Verdict in one paragraph

The negotiation mechanic is not cosmetic: a settled negotiation consumes the named lot, posts a
balanced cash/crop-sales entry, and moves buyer standing. The hidden reservation is genuinely
hidden from every agent-facing readout and is derived only from engine state. The hard band is a
real pre-sale gate. What keeps this from READY is the settlement seam itself: `settle_negotiated_sale`
hands `sellSpotLot` an authoritative mark, which short-circuits the shared grade/refusal quote, and
the handler itself never runs the lien guard or the shared lot-hold gate. In the fixed-seed
dispatcher probe a collateral-pledged lot that `lienSaleGuard` refuses settled for 12,000 cents
through the negotiation path.

## Method and evidence

- Read: every non-test `lat.md` doc file (excluding `plans/`, `deferred/`, `tests/`, `.cache/`) and
  the root `README.md`, as the prompt requires.
- Read: the negotiation source surface (`engine/negotiation.ts`, `tools/registry/advanced-systems.ts`,
  `advanced-systems-negotiation.ts`, `leases.ts`, `markets.ts`, `market-sale-paths.ts`, `lender.ts`,
  `buyer-standing.ts`, `observe*.ts`, `profit-opportunities.ts`, `input-schema-fallbacks.ts`,
  `runner/dispatcher.ts`, `lifecycle-drivers-environmental.ts`, catalog negotiation profiles).
- Ran: three **lightweight fixed-seed probes** with `bun` (not the test suite, not a golden test):
  two pure-function probes of `engine/negotiation.ts` on seed `'1'`, and one dispatcher probe on a
  seed-`'1'` opening state that called `open_negotiation` / `make_negotiation_offer` /
  `settle_negotiated_sale` / `get_negotiation_status` a handful of times.
- Did **not** run: the test suite, golden runs, or a full 365-day season (operator compute
  constraint). No end-to-end year artifact exists for this mechanic, and that absence is itself
  reported in stage 8.

## Evidence labels

- **source-verified** - read in this checkout (file/symbol cited).
- **probe** - fixed-seed result observed in this session with the small probes above.
- **committed-artifact** - a committed doc or artifact, not executed here.
- **not-run** - would need a full-year or provider run that was not authorized.

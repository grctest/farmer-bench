# The cash-bid-weight-advice farmer

Audit of FarmBench's noisy cash bids and sell/wait live-weight advice as
read-only signals an AI agent must interpret over a 365-day season.
Source: `prompts/sales-prompts/03-cash-bid-weight-advice-farmer.md`.
Re-derived 2026-12-28 against the current `src/`, `lat.md/` and tests.

## Verdict

**Working — all audit findings implemented and verified (2026-12-31).** Both
advertised signals are exposed through the dispatcher and through
`get_observation`, the bid is persisted with a bounded `signalRef` that
`sell_spot` accepts as decision evidence, and settlement still runs at the
engine quote. The downstream sale settles real cash and buyer standing.

Original audit gaps, now closed:

- the cash bid is persisted (`MarketRhythmState.cashBids`) and its `signalRef`
  resolves through `adviceSaleDecision`; the bid payload declares
  `settlementBasis: 'spotQuote'` and `signalPersisted: true`;
- the bid is clamped to the settleable quote (never above spot) and is
  phase-stable within a crop-day;
- the weight recommendation publishes separate processor and cull quotes so
  `send_to_processing` is no longer priced off the cull quote;
- `get_observation` surfaces each saleable lot's cash bid, each cattle/hog
  herd's weight advice, and `marketRhythmStatus`;
- species-only weight advice is marked `grounded: false` and names no outlet;
- `place_limit_order` defaults to a 7-day resting horizon and warns on a
  same-day expiry;
- `manage_markets` has an explicit closed provider schema with all four
  actions;
- `manage_markets action=calendar` reports `enabledBy` (the session stamps the
  seam at creation unless disabled).

No approved runtime model provider was invoked. Remaining verification notes
and the exact commands are in [verification.md](verification.md).

## Evidence classes used

- `source-verified` — code, docs and live-caller chain read in the current tree.
- `runtime-probed` — fixed `--seed 1` engine/dispatcher probes (recorded in
  [verification.md](verification.md)).
- `test-verified` — relevant unit tests executed and passing.

## Report contents

- [01-orientation.md](01-orientation.md) — observation exposure before a sale
- [02-bid-generation.md](02-bid-generation.md) — seeded bid tied to a market close
- [03-weight-class-advice.md](03-weight-class-advice.md) — sell/wait/finish advice
- [04-signal-interpretation.md](04-signal-interpretation.md) — bid + advice → lot decision
- [05-manage-markets-route.md](05-manage-markets-route.md) — `manage_markets` dispatcher routes
- [06-intent-versus-settlement.md](06-intent-versus-settlement.md) — limit-order intent and Night executor
- [07-caller-price-rejection.md](07-caller-price-rejection.md) — engine quote vs caller price
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — cash, receivable, NAV, standing
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked fixes
- [verification.md](verification.md) — anchors, commands, probe output

## Scope

In scope: market rhythm, cash bids, weight-class advice, limit-order intent and
Night settlement, observation exposure, provider schema surface.
Out of scope: fertility, livestock husbandry, machinery, home life, succession.

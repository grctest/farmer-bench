# The cash-bid-weight-advice farmer

Audit of FarmBench's noisy cash bids and sell/wait live-weight advice as
read-only signals an AI agent must interpret over a 365-day season.
Source: `prompts/sales-prompts/03-cash-bid-weight-advice-farmer.md`.
Re-derived 2026-12-28 against the current `src/`, `lat.md/` and tests.

## Verdict

**Partially working — the signal surface is real but advisory-only; it never
couples into settlement.** Both advertised signals exist, are exposed through
the dispatcher and return genuine seeded state. The downstream sale settles
real cash and buyer standing. However:

- the cash bid is not persisted and has no `signalRef` that `sell_spot` accepts;
- the bid is a symmetric ±2% noisy price and can exceed the settleable spot
  quote (observed `+8 c/bu` at seed 1, day 1);
- the weight recommendation is priced off a cull quote while the primary
  enabling tool is `send_to_processing`;
- `get_observation` does not surface either signal, so orientation relies on
  knowing to call `manage_markets`.

Per the audit rule, an advisory-only helper is a finding, not a passing result.
No approved runtime model provider was invoked.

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

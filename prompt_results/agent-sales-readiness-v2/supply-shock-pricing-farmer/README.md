# Supply-shock pricing — agent-readiness audit

Lens: input-side supply shocks re-quote fuel and fertilizer while
output-commodity shocks may be absent. Persona: an AI agent running one
fixed-seed 365-day season through the public tool surface (no live model
provider).

**Verdict: READY-WITH-GAPS.** Input shocks are seeded from the catalog, applied
to live input quotes and to rationing on the order path, and the supplier
price-shock draw fires. The gap is structural: the catalog is input-only, so no
shock ever re-quotes a crop sale; `supplyShockReadContext` says so explicitly
(`salePriceEffect: 'none'`).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Input quote read reports active shocks and multipliers. |
| 2 | Shock rolling | [02-shock-rolling.md](02-shock-rolling.md) | Annual lottery runs once per year from the live system. |
| 3 | Shock record | [03-shock-record.md](03-shock-record.md) | Commodity-specific record with magnitude and duration. |
| 4 | Price multiplier | [04-price-multiplier.md](04-price-multiplier.md) | Applied to inputs only; outputs never consult it. |
| 5 | Rationing | [05-rationing.md](05-rationing.md) | Rationing caps order fill and stock-out. |
| 6 | Input-market wiring | [06-input-market-wiring.md](06-input-market-wiring.md) | Supplier shock probability and size fire on the quote path. |
| 7 | Caller-price rejection | [07-caller-price-rejection.md](07-caller-price-rejection.md) | Caller prices are ignored on input orders and sales. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Shocked cost lands in cash; no output-shock artifact. |

See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (none); **historical** = CHANGELOG/lat.md past change.

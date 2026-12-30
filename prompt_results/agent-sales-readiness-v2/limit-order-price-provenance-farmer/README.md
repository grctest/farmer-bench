# Prompt: The limit-order-price-provenance farmer

Audit report for `prompts/sales-prompts/12-limit-order-price-provenance-farmer.md`, re-derived from the current tree on 2026-12-28.

## Verdict

**Partially ready.** The limit-order fill surface is live end-to-end: placement is intent-only, `settleLimitOrdersNight` fills at the engine's Night quote, and a fixed-seed `--seed 1` probe landed real cash, ledger, inventory and buyer-standing effects. The base-price provenance surface is not register-backed: live runs quote catalog `base_price` values whose `provenance.economics` is `estimate`/`low`, while neither `SOURCE_REGISTER` nor `PROVISIONAL_REGISTER` has a crop base-price row; the hard-coded `BASE_PRICES_CENTS`/`DEFAULT_PRICE_PROFILES` fallback is still live on no-market paths, and `BASE_PRICES_CENTS` has no production caller. No stop-order tool exists.

## Evidence summary

| Check | Result | Evidence |
|---|---|---|
| Tool exposure for limit orders | Pass | seed 1 `availableToolsForState`: `place_limit_order`, `cancel_limit_order`, `amend_limit_order` |
| Stop-order exposure | Missing | no stop-order symbol in `src/farmbench` |
| Placement moves no cash | Pass | seed 1 cash/NAV/standing unchanged; `cashEffectCents: 0` |
| Night fill uses engine quote | Pass | 1c limit filled at 460c; `settleLimitOrdersNight` -> `spotQuoteForLot` |
| Fill posts real cash/ledger | Pass | ledger cash debit 460,000; friction 1,150; lot consumed |
| Base prices from catalog | Pass in normal run | seed 1 corn base 460 matches catalog, not literal 500 |
| Base-price provenance registered | Fail | no crop base-price rows in either register; `catalogProvenanceRegister` has 103 ids, none for crop quotes |
| Scripted limit-fill scenario | Fail | `runSalesMechanicScenario('limit_order_fill','1')` -> `VALIDATION_ERROR` |
| Full 365-day sweep | Not run | fixed 365-day contract verified at day 1 Night only; runtime cost noted |

## Report contents

- [01-orientation.md](01-orientation.md) — observation and tool exposure before a sale
- [02-order-placement.md](02-order-placement.md) — `place_limit_order` intent-only seam
- [03-fill-engine.md](03-fill-engine.md) — `settleLimitOrdersNight` wiring and gates
- [04-base-prices.md](04-base-prices.md) — catalog prices versus hard-coded fallbacks
- [05-provenance-registers.md](05-provenance-registers.md) — `PROVISIONAL_REGISTER` and `SOURCE_REGISTER` coverage
- [06-caller-price-rejection.md](06-caller-price-rejection.md) — caller pricing versus engine quotes
- [07-settlement.md](07-settlement.md) — ledger, cash, receivables, buyer standing
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — fixed-seed evidence and 365-day scope
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — anchors and probe commands/results

## Method

- `source-verified`: inspected the cited `lat.md` docs and source files, symbols and live-caller chains.
- `runtime-probed`: fixed-seed `--seed 1` dispatcher probes through `createRun` + `createSession` + `invokeTool`, using an in-memory harvested corn lot to exercise the limit-order path without a provider model.
- The full 365-day grid simulation was not run in this pass; the limitation is recorded in [08-settlement-and-evidence.md](08-settlement-and-evidence.md) and [findings-and-fixes.md](findings-and-fixes.md).

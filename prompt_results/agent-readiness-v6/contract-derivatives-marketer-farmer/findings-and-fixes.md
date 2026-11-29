# Findings and fixes — contract and derivatives marketer

Severity-ranked findings re-derived from current source at commit `b170effbbb0f7473ba89e2949e8633039fece41e`. Each fix names the owning symbol and carries a proposed positive and negative regression.

**Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days (1460 ticks). All evidence **source-verified**; no runtime probe.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V35-01 | Critical → resolved | FIXED | Repeated `settle_option` no longer re-releases margin or posts cash | `advanced-systems.ts#settleOptionTool:879-885,898-901`; `options.ts#optionSettlementCashFlowCents:477-483`, `#settleOptionPosition:424,438` |
| V35-02 | Medium | STILL OPEN | Physical-grain hedge constraint is persona intent, not an enforced gate | `advanced-systems.ts#openOptionTool:688-757`; `engine/options.ts#openOptionPosition:202` |
| V35-03 | Low | STILL OPEN | Market read tools cited under stale registry owners | `observe.ts:856`; `market-channels.ts:311`; `advanced-systems.ts:170` |

## V35-01 — Repeated settlement money-mint (FIXED)

**Evidence class:** source-verified.

The prior Critical finding no longer reproduces anywhere in the live path. (1) The `settle_option` handler (`tools/registry/advanced-systems.ts:869-885`) looks up `positionId` and immediately returns `UNKNOWN_POSITION` or `ALREADY_SETTLED` for a non-open position before touching the ledger. (2) `optionSettlementCashFlowCents` (`engine/options.ts:473-498`) begins with `if (position.status !== 'open' || settlement.cashCents === 0)` returning `{0,0,0}`, so even a defensive call cannot release margin twice. (3) `settleOptionPosition` (`:392-444`) sets `marginCents: 0` on both exercised and expired records. (4) Caller `underlyingPriceCents`/`exercise` are collected into `ignoredArgs` (`:898-901`) and the mark is taken from `marketPrice(market, position.underlyingCropId)` (`:892-896`). No source-derived double-post remains.

**Fix (residual):** None required; optionally add an invariant that a settled position has `marginCents === 0`.

**Positive regression:** A short position settled once releases margin exactly once and cannot be settled again. **Negative regression:** A second `settle_option` returns `ALREADY_SETTLED` with zero cash delta and an unchanged ledger posting count.

## V35-02 — Hedge constraint not enforced (Medium, STILL OPEN)

**Evidence class:** source-verified.

`open_option` (`advanced-systems.ts:688-757`) validates catalog contract id, side, quantity, strike and optional floor, then calls `openOptionPosition` (`options.ts:202`). No inventory, forward-contract or physical-position check exists; the tool description advertises only premium/margin mechanics (`:683-684`). The persona's "options only to hedge physical grain" is intent, not an enforced gate.

**Fix:** Add a `hedgeExposure` field tying each position to a lot, inventory quantity or signed forward contract; require it in `open_option` (or return `NO_PHYSICAL_EXPOSURE`) and expose it in `get_options`.

**Positive regression:** An option opened against an existing lot/forward contract is accepted and marked as a hedge. **Negative regression:** `open_option` with no physical exposure is rejected with `NO_PHYSICAL_EXPOSURE` and posts no premium.

## V35-03 — Stale owner citations (Low, STILL OPEN)

**Evidence class:** source-verified.

The prompt maps `get_market_prices` to `markets.ts#marketsToolEntries` and `get_market_standing` to `markets.ts`, but direct reads resolve `get_market_prices` at `tools/registry/observe.ts:856`, `get_market_standing` at `tools/registry/market-channels.ts:311`, and `get_options` at `tools/registry/advanced-systems.ts:170`. Names and phases are correct; only ownership citations are stale.

**Fix:** Update the prompt/doc map to the current owners with narrow symbol links.

**Positive regression:** A lookup of `get_market_standing` resolves to `market-channels.ts#marketChannelsToolEntries`. **Negative regression:** A lookup under `markets.ts#marketsToolEntries` for `get_market_standing` reports a stale citation.

# Findings and fixes — contract and derivatives marketer

Severity-ranked findings re-derived from current source at commit `b22a8a34`. Each fix names the owning symbol and carries a positive and negative regression.

**Frame:** seed 1 (not probed) · rulesetId `standard` · opening scenario: default/base (not probed) · horizon 365 days (1460 ticks). All evidence below is **source-verified**; no runtime probe was run.

| ID | Severity | Status | Title | Primary evidence |
|---|---|---|---|---|
| V35-01 | Critical | STILL OPEN | Repeated `settle_option` re-releases margin and posts cash on a closed short | `advanced-systems.ts#settleOptionTool:860-988`; `options.ts#settleOptionPosition:390-405` / `#optionSettlementCashFlowCents:469-487` |
| V35-02 | Medium | STILL OPEN | Physical-grain hedge constraint is persona intent, not an enforced gate | `advanced-systems.ts#openOptionTool:673-745`; `options.ts#openOptionPosition:201` |
| V35-03 | Low | STILL OPEN | Market read tools cited under stale registry owners | `observe.ts:832`; `market-channels.ts:311`; `advanced-systems.ts:167` |

## V35-01 — Repeated `settle_option` re-releases margin and credits a short position (Critical, STILL OPEN)

**Evidence class:** source-verified.

The `settle_option` handler (`advanced-systems.ts:872-881`) checks only that `positionId` resolves. `settleOptionPosition` returns a zero-cash settlement with `reason:'expired'`/`'exercised'` when `position.status !== 'open'` (`options.ts:398-405`), but `optionSettlementCashFlowCents` still returns `marginReleaseCents = position.marginCents` for a short (`:480-481`) and the handler posts that flow again (`:946-964`), replacing the position with the same non-open record (which retains `marginCents`, since `settleOptionPosition` spreads `...position` at `:418-422`/`:431-435`). A second `settle_option` call on an expired or exercised short re-posts the margin release (and, for an exercised short whose `cashCents !== 0` on the first pass, re-posts settlement cash on the second). This is a caller-reachable money-mint/state-corruption path derived from source arithmetic; no runtime probe was run.

**Fix:** Guard `settle_option` with `if (position.status !== 'open') return { state, code: 'ALREADY_SETTLED', data: { positionId, status: position.status } };` before calling `settleOptionPosition`; make `optionSettlementCashFlowCents` return all-zero flows when `settlement.cashCents === 0` or the position is non-open; clear `marginCents` on the settled record.

**Positive regression:** A short position settled once releases margin exactly once and cannot be settled again.

**Negative regression:** A second `settle_option` on the same expired short returns `ALREADY_SETTLED` with zero cash delta and an unchanged ledger posting count.

## V35-02 — Physical-grain hedge constraint is persona intent, not an enforced gate (Medium, STILL OPEN)

**Evidence class:** source-verified.

`open_option` (`advanced-systems.ts:685-745`) validates catalog contract id, side, quantity, strike and optional floor, but performs no inventory, forward-contract or physical-position check. `openOptionPosition` (`options.ts:201`) records a position without a hedge-exposure link. The persona description says options are used only to hedge physical grain, but no live caller enforces that; the tool description advertises only premium/margin mechanics (`:680-681`).

**Fix:** Add a `hedgeExposure` field tying each option position to a lot, inventory quantity or signed forward contract; require it in `open_option` (or return `NO_PHYSICAL_EXPOSURE`) and expose it in `get_options`.

**Positive regression:** An option opened against an existing lot/forward contract is accepted and marked as a hedge.

**Negative regression:** An `open_option` with no physical exposure is rejected with `NO_PHYSICAL_EXPOSURE` and posts no premium.

## V35-03 — Market read tools cited under stale registry owners (Low, STILL OPEN)

**Evidence class:** source-verified.

The prompt maps `get_market_prices` to `markets.ts#marketsToolEntries` and `get_market_standing` to `markets.ts`, but current source registers the former in `observe.ts:832` and the latter in `market-channels.ts:311`; `get_options` is in `advanced-systems.ts:167`. Tool names and phases are correct; ownership citations are stale.

**Fix:** Update the prompt/doc map to the current owners with narrow symbol links.

**Positive regression:** A lookup of `get_market_standing` resolves to `market-channels.ts#marketChannelsToolEntries`.

**Negative regression:** A lookup under `markets.ts#marketsToolEntries` for `get_market_standing` must report a stale citation.

# Findings and fixes

Severity-ranked findings with exact fixes and regression scenarios.

Frame: seed: not probed (source-only) · rulesetId: `standard` (root README default) · opening scenario id: not probed · horizon: 365 days

| ID | Severity | Title | Primary evidence |
|---|---|---|---|
| V35-01 | Critical | Repeated settle_option re-releases margin and credits a short position | tools/registry/advanced-systems.ts#settleOptionTool:872-985; engine/options.ts#settleOptionPosition:390-405/#optionSettlementCashFlowCents:469-487 |
| V35-02 | Medium | Physical-grain hedge constraint is persona intent, not an enforced gate | tools/registry/advanced-systems.ts#openOptionTool:673-760; engine/options.ts#openOptionPosition:201 |
| V35-03 | Low | Market read tools cited under stale registry owners | observe.ts#observeToolEntries get_market_prices; market-channels.ts#marketChannelsToolEntries get_market_standing; advanced-systems.ts#advancedSystemsToolEntries get_options |

## V35-01 — Repeated settle_option re-releases margin and credits a short position (Critical)

**Evidence class:** source-verified

The `settle_option` handler checks only that `positionId` resolves (advanced-systems.ts:876-881). `settleOptionPosition` returns a zero-cash settlement with `reason: "expired"`/`"exercised"` when `position.status !== "open"` (options.ts:398-405), but `optionSettlementCashFlowCents` still returns `marginReleaseCents = position.marginCents` for a short (:480-481) and `-premiumTotalCents` for an exercised short (:474-479). The handler posts those flows again and replaces the position with the same non-open record (:905-980), so a second `settle_option` call on an expired or exercised short re-posts the margin release (and, for exercised shorts, a premium credit). This is a caller-reachable money-mint/state-corruption path derived from source arithmetic; no runtime probe was run (source-verified).

**Fix:** Guard `settle_option` with `if (position.status !== "open") return { state, code: "ALREADY_SETTLED", data: { positionId, status: position.status } };` before calling `settleOptionPosition`, and make `optionSettlementCashFlowCents` return all-zero flows when `settlement.reason` corresponds to a non-open status or when `settlement.cashCents === 0`.

**Positive regression:** A short position settled once releases margin exactly once and cannot be settled again.

**Negative regression:** A second `settle_option` on the same expired short returns `ALREADY_SETTLED` with zero cash delta and an unchanged ledger posting count.

## V35-02 — Physical-grain hedge constraint is persona intent, not an enforced gate (Medium)

**Evidence class:** source-verified

`open_option` validates catalog contract id, side, quantity and strike (advanced-systems.ts:685-745) but performs no inventory, forward-contract or physical-position check. The engine `openOptionPosition` likewise records a position without a hedge-exposure link. The persona description says options are used only to hedge physical grain, but no live caller enforces that; the tool description itself only advertises premium/margin mechanics (source-verified).

**Fix:** Add a `hedgeExposure` field tying each option position to a lot, inventory quantity or signed forward contract; require it in `open_option` (or return `NO_PHYSICAL_EXPOSURE`) and expose it in `get_options`.

**Positive regression:** An option opened against an existing lot/forward contract is accepted and marked as a hedge.

**Negative regression:** An `open_option` with no physical exposure is rejected with `NO_PHYSICAL_EXPOSURE` and posts no premium.

## V35-03 — Market read tools cited under stale registry owners (Low)

**Evidence class:** source-verified

The prompt maps `get_market_prices` to `markets.ts#marketsToolEntries` and `get_market_standing` to `markets.ts`, but current source registers the former in observe.ts and the latter in market-channels.ts; `get_options` is in advanced-systems.ts. Tool names and phases are correct; ownership citations are stale (source-verified).

**Fix:** Update the prompt/doc map to the current owners with narrow symbol links.

**Positive regression:** A lookup of `get_market_standing` resolves to market-channels.ts#marketChannelsToolEntries.

**Negative regression:** A lookup under markets.ts#marketsToolEntries for `get_market_standing` must report a stale citation.

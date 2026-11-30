# Findings and fixes — contract and derivatives marketer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### V35-02 — Medium — Hedge constraint not enforced

**Finding (source-verified).** `open_option` (`advanced-systems.ts:688-757`) validates catalog contract id, side, quantity, strike and optional floor, then calls `openOptionPosition` (`options.ts:202`). No inventory, forward-contract or physical-position check exists; the tool description advertises only premium/margin mechanics (`:683-684`). The persona's "options only to hedge physical grain" is intent, not an enforced gate.

**Fix.** Add a `hedgeExposure` field tying each position to a lot, inventory quantity or signed forward contract; require it in `open_option` (or return `NO_PHYSICAL_EXPOSURE`) and expose it in `get_options`.

**Positive regression scenario (proposed).** An option opened against an existing lot/forward contract is accepted and marked as a hedge.

**Negative regression scenario (proposed).** `open_option` with no physical exposure is rejected with `NO_PHYSICAL_EXPOSURE` and posts no premium.

### V35-03 — Low — Stale owner citations

**Finding (source-verified).** The prompt maps `get_market_prices` to `markets.ts#marketsToolEntries` and `get_market_standing` to `markets.ts`, but direct reads resolve `get_market_prices` at `tools/registry/observe.ts:856`, `get_market_standing` at `tools/registry/market-channels.ts:311`, and `get_options` at `tools/registry/advanced-systems.ts:170`. Names and phases are correct; only ownership citations are stale.

**Fix.** Update the prompt/doc map to the current owners with narrow symbol links.

**Positive regression scenario (proposed).** A lookup of `get_market_standing` resolves to `market-channels.ts#marketChannelsToolEntries`.

**Negative regression scenario (proposed).** A lookup under `markets.ts#marketsToolEntries` for `get_market_standing` reports a stale citation.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **V35-01 — repeated-settlement money-mint (Critical) — resolved (source-verified).** Closed by: tools/registry/advanced-systems.ts#settleOptionTool (ALREADY_SETTLED / UNKNOWN_POSITION before ledger) + engine/options.ts#optionSettlementCashFlowCents (zero flow for non-open positions).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/market-system.ts#depositFuturesMargin`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_ENABLING_TOOL`, `src/farmbench/engine/market-system.ts#FUTURES_MARGIN_CURE_DAYS`. Changed files: `src/farmbench/engine/market-system.ts`, `src/farmbench/engine/options.ts`, `src/farmbench/engine/markets.ts`, `src/farmbench/tools/registry/markets.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

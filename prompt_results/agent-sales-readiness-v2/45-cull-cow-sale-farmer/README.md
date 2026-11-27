# Cull-cow-sale farmer — agentic readiness audit (v2)

**Lens.** Cull animals sell through a no-counterparty path with engine price curves and standstill gates. Scope is cull-to-cash transmission only; crop marketing, grain grades, dairy components and home life are out of scope.

**Evidence legend.** `[SV]` = source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` = fixed-seed `--seed 1` dispatcher probe — **not executed** in this audit. No live model provider was invoked.

**Verification boundary.** `bun` is not on PATH and `node_modules/.bin` plus several CLI modules return injected `Input/output error` in this environment, so no runtime season probe was run. Every finding is backed by a file/symbol pair plus its live-caller chain; no probe result is claimed.

## Verdict

**Partially ready (source-verified).** The suspected dead/advisory seam is mostly closed: the engine cull curve, standstill/withdrawal gate and transport welfare are live callers of settlement, and cash, herd state and buyer reputation really move. Two gaps remain: (1) the observation cull quote is a stand-alone formula pointing at `send_to_processing`, not at the sale tool, and (2) a second cull outlet settles at a flat price with no buyer standing.

## Grounding

Read root `README.md` and the non-test docs, especially `lat.md/livestock.md#Herds`, `lat.md/livestock-systems.md#Welfare and husbandry`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md#Animal care`, `lat.md/compliance-trade.md#Food safety`, `lat.md/events-markets.md#Markets and prices`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-plumbing.md#Livestock sales and processing`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/agent-readiness.md#Sales and valuation prompts`, `lat.md/simulation.md#Phase clock` (4 phases x 365 days, `src/farmbench/engine/clock.ts#PHASE_WINDOWS`).

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Cull attributes surface; quote is a different formula and names the wrong tool. |
| 2. Cull selection | [stage-2-cull-selection.md](stage-2-cull-selection.md) | `cullClassForHerd` is state-derived and re-readable. |
| 3. Engine price curve | [stage-3-engine-price-curve.md](stage-3-engine-price-curve.md) | Curve authoritative in `sellLivestock`; `cull_livestock` flat. |
| 4. Standstill gate | [stage-4-standstill-gate.md](stage-4-standstill-gate.md) | Real block via `livestockSaleGate`; not pre-observable. |
| 5. Transport welfare | [stage-5-transport-welfare.md](stage-5-transport-welfare.md) | Payout multiplier and violation live; mortality echo-only. |
| 6. Sale call | [stage-6-sale-call.md](stage-6-sale-call.md) | Routed; caller prices and premium class assertions rejected. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Balanced cash posting, value removal and reputation live. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Source-verified; no season probe; reference lens exists. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01..F-04. |

## Cross-cutting source facts

- `sellLivestock` is defined at `src/farmbench/tools/livestock/registry-livestock.ts:2151`, routed by `LIVESTOCK_ACTION_HANDLERS.sell` (`:2502`) from `manage_livestock action='sell'` (`:2469-2493`). Earlier audit line numbers (`:1255-1583`) are stale.
- `cullQuoteForHerd` (`:2028-2066`) calls `defaultCullPriceCentsPerHead` (`src/farmbench/engine/livestock-breeding.ts:140`) and `cullPriceCurve` (`src/farmbench/engine/livestock-ration.ts:1228`); both are also called in `sellLivestock` at `:2175` and `:2211`.
- `saleGateForHerd` (`src/farmbench/engine/livestock-cohorts.ts:1493`) is called by `livestockSaleGate` (`src/farmbench/engine/livestock-sale-gate.ts:360`) and by the milk handler (`registry-livestock.ts:1265`); `sellLivestock` reaches it via `liveHeadSaleGateBlock` (`:2082` -> `:2252`).
- `transportWelfare` (`src/farmbench/engine/livestock-welfare.ts:320`) is called at `registry-livestock.ts:2323` and `src/farmbench/tools/registry/animal-care.ts:908`.
- Second outlet `cull_livestock` at `animal-care.ts:855-960` shares the gate but not the curve or reputation call.

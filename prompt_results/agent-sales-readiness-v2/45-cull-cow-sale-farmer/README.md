# Cull-cow-sale farmer — agentic readiness audit (v2, re-run on current source)

**Lens.** Cull animals sell through a no-counterparty path with engine price curves and standstill gates. Scope is cull-to-cash transmission only; crop marketing, grain grades, dairy components and home life are out of scope.

**Evidence legend.** `[SV]` source-verified by direct read of the cited file/symbol and its live-caller chain. `[RP]` runtime-probed with a fixed-seed dispatcher session (`createRun({seed:'1'})` → `createSession` → `invokeTool`, local `bun` binary). `[CA]` committed artifact (`docs/reference/scripted-year-baseline.json`). No live model provider was invoked.

**Verification boundary.** All findings were re-derived against current `src/` on this run; probes executed successfully with the local Bun 1.4.5 binary. Findings inherited from the stale v2 pack that are now fixed are listed at the end and are **not** counted as open.

## Verdict

**Partially ready.** The core seam is live: the engine class/lateness curve drives `sellLivestock`, the authoritative gate blocks before cash, caller prices are ignored, and cash, herd value and buyer standing move. Two real gaps remain: the second cull outlet (`cull_livestock`) prices off the flat listed value without class curve, commission or reputation, and transport mortality is reported as a number but never deducted from the herd. Seed-1 observation publishes no cull slice for the opening prime-class layer herd.

## Grounding

Read root `README.md` and the non-test docs, especially `lat.md/livestock.md#Herds`, `lat.md/marketing-channels.md`, `lat.md/community-welfare.md#Animal care`, `lat.md/compliance-trade.md#Food safety`, `lat.md/events-markets.md#Markets and prices`, `lat.md/scoring.md#NAV and outcomes`, `lat.md/tool-catalog.md#Field and animals`, `lat.md/tool-plumbing.md#Livestock sales and processing`, `lat.md/tool-domains.md#Schema fallbacks`, `lat.md/agent-readiness.md#Sales and valuation prompts`, `lat.md/simulation.md#Phase clock`.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Quote/curve code is correct; seed-1 opening herd is prime so no cull slice surfaces. |
| 2. Cull selection | [stage-2-cull-selection.md](stage-2-cull-selection.md) | State-derived class and attributes re-readable. |
| 3. Engine price curve | [stage-3-engine-price-curve.md](stage-3-engine-price-curve.md) | Curve authoritative in `sellLivestock`; `cull_livestock` stays flat. |
| 4. Standstill gate | [stage-4-standstill-gate.md](stage-4-standstill-gate.md) | Real block before cash; gate result not pre-observable in cull slice. |
| 5. Transport welfare | [stage-5-transport-welfare.md](stage-5-transport-welfare.md) | Payout multiplier and violation live; mortality echo-only. |
| 6. Sale call | [stage-6-sale-call.md](stage-6-sale-call.md) | Routed; caller price and premium class rejected. |
| 7. Settlement ticket | [stage-7-settlement-ticket.md](stage-7-settlement-ticket.md) | Balanced cash posting, herd removal and reputation live. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Probe + committed lens delta; lens delta is a proxy transform. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01..F-03 (all open); fixed items listed separately. |

## Cross-cutting source facts

- `sellLivestock` is defined at `src/farmbench/tools/livestock/registry-livestock.ts:2151`, dispatched by `LIVESTOCK_ACTION_HANDLERS.sell` (`:2502`) from `manage_livestock action='sell'`.
- `cullQuoteForHerd` (`:2028`) calls `defaultCullPriceCentsPerHead` (`engine/livestock-breeding.ts:140`) and `cullPriceCurve` (`engine/livestock-ration.ts:1228`); settlement re-calls both at `:2175` and `:2211`.
- `liveHeadSaleGateBlock` (`:2082`) is shared by `sellLivestock` (`:2252`) and `cull_livestock` (`tools/registry/animal-care.ts:899`); it reaches `livestockSaleGate` (`engine/livestock-sale-gate.ts:274`) and `saleGateForHerd` (`engine/livestock-cohorts.ts:1493`, called at `livestock-sale-gate.ts:360`).
- `transportWelfare` (`engine/livestock-welfare.ts:320`) is called by `sellLivestock` (`:2323`), `cull_livestock` (`animal-care.ts:908`), `registry-livestock-depth.ts:328` and `livestock-processing.ts:841`.
- Provider schema exposes `head`/`animalIds`/`transport`/`cullClass`/`monthsLate` (`tools/input-schema-fallbacks.ts:755,585,351,784,785`) and removes `priceCentsPerHead` (`:262`).

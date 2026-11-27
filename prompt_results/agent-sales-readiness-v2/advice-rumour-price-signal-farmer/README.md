# Advice-rumour-price-signal farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Partially ready — advice genuinely moves a spot sale; rumours remain observation-only and the published lens is a proxy.**

The named advisory-only seam is fixed for paid analyst advice: a lag-delivered, freshness-checked signal shifts the engine quote by at most 100 bps inside `sell_spot`. The rumour half stays cosmetic by design, and the committed counterfactual only changes the corn spot price.

**Lens:** Noisy advice and rumours with published accuracy, bias and lag should improve sale timing.

**Persona:** Seed-1 agent reading published advice accuracy/bias/lag and seeded briefing rumours, then timing a sale on the signal.

## Scope and method

- Design grounding: [[lat.md/information-programs.md#Information]], [[programs]], [[and insurance#Advice and rumours]], [[lat.md/events-markets.md]], [[lat.md/community-welfare.md#Community and welfare#Counterparty reputation]], [[lat.md/marketing-channels.md#Advice-led spot decisions]], [[README.md.]].
- All section-3 symbols were opened in current source and their live callers traced recursively across `src/`; caller-price rejection was checked at each settlement path.
- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- No source, test, config, `lat.md/`, golden or reference artifact was modified.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: source terms and pending/delivered signals are observable. |
| 2. Source table | [stage-2-source-table.md](stage-2-source-table.md) | WORKS: eight sources with real accuracy, bias, lag, cost and conflict flag. |
| 3. Advice observation | [stage-3-advice-observation.md](stage-3-advice-observation.md) | WORKS: noise and bias shape a published, bounded signal. |
| 4. Rumour reliability | [stage-4-rumour-reliability.md](stage-4-rumour-reliability.md) | WORKS as observation, BROKEN as sale input. |
| 5. Tool exposure | [stage-5-tool-exposure.md](stage-5-tool-exposure.md) | WORKS: both registries are live in the dispatcher. |
| 6. Signal-to-sale | [stage-6-signal-to-sale.md](stage-6-signal-to-sale.md) | WORKS for paid advice: the named advisory-only seam is fixed. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS: caller supplies only a reference id, never a value. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | ADVICE SALE IS REAL; published lens is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 6 ranked findings with file/symbol fixes |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence and unprobed boundaries |

## Cross-cutting facts

- Committed artifact `docs/reference/scripted-year-baseline.json`: scripted seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812 cents (all `profitable:false`); `README.md:3-5`.
- All eight sales lenses in that artifact are `marketLens` rows that set `market.corn price` and run `sell_spot` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:630-655,1061-1101`); none was marked `proxy:true` even though `LensCounterfactualSpec.proxy` exists (`:199-200,224-244,1453-1456`).
- Engine-derived prices win at settlement: `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:113-130`) and `fallbackArgKeysFor` rejection filter (`src/farmbench/tools/input-schema-fallbacks.ts:881-899`).
- Four-phase/365-day clock is in `src/farmbench/engine/clock.ts:20`; evening-only close in `src/farmbench/engine/markets.ts:459-534`; night settlement in `src/farmbench/engine/market-system.ts:323-331` and `src/farmbench/engine/finance-system.ts:90-151`.

## Blockers

No bun runtime for dispatcher probe. Rumour influence is absent by design, so the combined lens cannot be fully satisfied without a new bridge.

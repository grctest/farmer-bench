# Macro-coupling farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Partially ready — commodity leg is live; energy leg is hard-coded to zero at every caller; the FSA baseline is not the coupling baseline.**

`MACRO_COUPLING_BETAS` publishes real nonzero commodity and energy coefficients, but both production call sites omit the energy move so it defaults to 0. `commodityReferenceMovePct` uses the live corn close against the catalog profile base, not `FSA_CALIBRATED_REFERENCE_CENTS`.

**Lens:** Beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg.

**Persona:** Seed-1 agent tracking corn moves, reading beta-adjusted input quotes and deciding when selling still nets a profit after coupled input costs.

## Scope and method

- Design grounding: [[lat.md/enterprise-economics.md]], [[lat.md/catalog-domains.md#Catalog domains#Products]], [[markets]], [[and finance]], [[lat.md/validity.md#Validity#Calibration and performance]], [[lat.md/events-markets.md#Markets and risks#Markets and prices]], [[lat.md/marketing-channels.md#Input market quote derivation]], [[README.md.]].
- All section-3 symbols were opened in current source and their live callers traced recursively across `src/`; caller-price rejection was checked at each settlement path.
- Probe method: isolated engine functions imported with a Node 26 ESM loader that transpiles TypeScript via typescript.transpileModule; calls made with the fixed seed `1` where the function is seeded. These are runtime-probed pure-function calls, NOT dispatcher or full-season probes.
- Full `farmbench run --driver ... --seed 1` dispatcher probe NOT run: bun is not installed in this environment and `node src/farmbench/cli.ts` fails with ERR_UNSUPPORTED_ESM_URL_SCHEME on `bun:` imports. The Node loader covers pure engine functions only. No live model provider was invoked.
- No source, test, config, `lat.md/`, golden or reference artifact was modified.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: commodity move and adjusted input quotes are surfaced together by get_input_market. |
| 2. Beta table | [stage-2-beta-table.md](stage-2-beta-table.md) | TABLE REAL, CALL SITE HALF-WIRED: the named suspect seam is confirmed. |
| 3. Reference move | [stage-3-reference-move.md](stage-3-reference-move.md) | WORKS: seeded move from the real evening close. |
| 4. Adjusted quote | [stage-4-adjusted-quote.md](stage-4-adjusted-quote.md) | WORKS for the commodity leg on the live order path. |
| 5. Calibration | [stage-5-calibration.md](stage-5-calibration.md) | CONFIRMED GAP: FSA reference is real but used by programs, not coupling. |
| 6. Live wiring | [stage-6-live-wiring.md](stage-6-live-wiring.md) | WORKS: three live callers, but energy omitted at all three. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS: engine quote authoritative; schema noise remains. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | COST IS REAL; published evidence is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 6 ranked findings with file/symbol fixes |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence and unprobed boundaries |

## Cross-cutting facts

- Committed artifact `docs/reference/scripted-year-baseline.json`: scripted seeds 1/2/3 profit −20,105,289 / −26,548,381 / −13,077,812 cents (all `profitable:false`); `README.md:3-5`.
- All eight sales lenses in that artifact are `marketLens` rows that set `market.corn price` and run `sell_spot` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:630-655,1061-1101`); none was marked `proxy:true` even though `LensCounterfactualSpec.proxy` exists (`:199-200,224-244,1453-1456`).
- Engine-derived prices win at settlement: `IGNORED_SALE_PRICE_ARGS` (`src/farmbench/engine/markets.ts:113-130`) and `fallbackArgKeysFor` rejection filter (`src/farmbench/tools/input-schema-fallbacks.ts:881-899`).
- Four-phase/365-day clock is in `src/farmbench/engine/clock.ts:20`; evening-only close in `src/farmbench/engine/markets.ts:459-534`; night settlement in `src/farmbench/engine/market-system.ts:323-331` and `src/farmbench/engine/finance-system.ts:90-151`.

## Blockers

No bun runtime; full dispatcher probe not run. Energy leg is deliberately zeroed, so the lens cannot be end-to-end complete until an energy reference exists.

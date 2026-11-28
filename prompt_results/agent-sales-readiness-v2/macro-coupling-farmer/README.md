# Macro-coupling farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Partially ready.** The commodity beta leg is live and settles cash, but the energy leg is hard-coded to zero at every production caller and every published lens proof is a corn spot-price proxy.

**Lens:** Beta pass-through from commodity prices into input quotes, with a hard-coded zero energy leg. **Persona:** seed-1 agent reading beta-adjusted input quotes and selling only when the coupled input cost still nets a profit.

## Method and evidence labels
- Design grounding: `lat.md/enterprise-economics.md`, `lat.md/catalog-domains.md#Catalog domains#Products, markets, and finance`, `lat.md/validity.md`, `lat.md/marketing-channels.md#Input market quote derivation#Product quote`, plus `README.md`.
- Evidence: **source-verified** (file/symbol + live caller), **runtime-probed** (Node 26 TS-transpile loader, seed 1), **committed-artifact** (`docs/reference/scripted-year-baseline.json`).
- No bun: no full dispatcher probe; runtime probes are pure-function calls. No model provider invoked. No source/test/config/`lat.md`/artifact modified.

## Document index
| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: commodity moves and quotes are co-visible; FSA baseline not exposed. |
| 2. Beta table | [stage-2-beta-table.md](stage-2-beta-table.md) | PARTIAL: betas real, energy coefficients never fed. |
| 3. Reference move | [stage-3-reference-move.md](stage-3-reference-move.md) | WORKS: seeded deviation from the actual evening close base. |
| 4. Adjusted quote | [stage-4-adjusted-quote.md](stage-4-adjusted-quote.md) | PARTIAL: commodity leg applies; energy leg zero. |
| 5. Calibration | [stage-5-calibration.md](stage-5-calibration.md) | GAP: FSA calibrated reference is not the coupling baseline. |
| 6. Live wiring | [stage-6-live-wiring.md](stage-6-live-wiring.md) | PARTIAL: quote path is called; read quote omits supplier shock. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS; one Low raw-JSON parity nit. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | REAL CASH, but lens proof is a spot-price proxy. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 4 open + 1 partial-low + 1 works note |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence, boundaries |

## Cross-cutting facts
- `MACRO_COUPLING_BETAS` (`engine/input-market.ts:58-65`) publishes fertilizer 0.35/0.25, chemical 0.2/0.15, diesel 0.1/0.6, feed 0.45/0.05 (commodity/energy). (**source-verified**)
- All three production callers of `macroAdjustedUnitPriceCents` pass three arguments, so `energyMovePct` defaults to 0: `input-market.ts:706-710`, `market-input-quote.ts:73-77`, `machinery.ts:1178-1182`. (**source-verified**)
- `FSA_CALIBRATED_REFERENCE_CENTS.corn = 442` (`calibrated-finance.ts:281-286`) is consumed only by `engine/fsa.ts`, `engine/programs.ts` and the programs tool — not by the coupling path. (**source-verified**)
- Committed artifact: seeds 1/2/3 all `profitable:false`; eight sales lenses are `marketLens` spot-price rows with `pass:true` and no proxy flag. (**committed-artifact**)

## Now-fixed since the prior sweep
- The beta table itself is no longer a stub: real per-input commodity/energy coefficients are published. The remaining defect is threading the energy leg, not the table. (**source-verified**)
- Caller-price rejection is enforced in the live schema (`fallbackArgKeysFor`), downgrading the old raw-JSON finding to Low. (**source-verified** + runtime-probed)

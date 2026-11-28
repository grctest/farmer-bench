# Advice-rumour-price-signal farmer — agentic readiness audit (agent-sales-readiness-v2)

**Verdict: Price-advice path is live and settled; the rumour/non-price layers remain advisory.** Published accuracy, bias and lag now drive a real, bounded spot-sale price shift, so the named "cosmetic advice" seam is fixed. Rumours stay observations and the published lens remains a spot-price proxy.

**Lens:** Noisy advice and rumours with published accuracy, bias and lag should improve sale timing. **Persona:** seed-1 agent buying reads, weighing fidelity and timing a sale.

## Method and evidence labels
- Design grounding: `lat.md/information-programs.md#Information, programs, and insurance#Advice and rumours`, `lat.md/events-markets.md`, `lat.md/community-welfare.md`, plus `README.md`.
- Evidence: **source-verified**, **runtime-probed** (Node 26 TS loader, seed 1), **committed-artifact**. No bun, no dispatcher season, no model provider, no edits outside this folder.

## Document index
| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | WORKS: `get_advice` and briefing rumours are visible before sale. |
| 2. Source table | [stage-2-source-table.md](stage-2-source-table.md) | WORKS: eight sources with real accuracy/bias/lag/cost. |
| 3. Advice observation | [stage-3-advice-observation.md](stage-3-advice-observation.md) | WORKS: seeded noise scaled by (1−accuracy), coarse published band. |
| 4. Rumour reliability | [stage-4-rumour-reliability.md](stage-4-rumour-reliability.md) | WORKS but observation-only; bands seeded on live briefing path. |
| 5. Tool exposure | [stage-5-tool-exposure.md](stage-5-tool-exposure.md) | WORKS: both registry entries registered; value-of-info advisory. |
| 6. Signal-to-sale | [stage-6-signal-to-sale.md](stage-6-signal-to-sale.md) | PARTIAL: fresh price signal shifts spot ≤1%; other topics advisory. |
| 7. Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | WORKS; Low schema allowlist nit. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Lens is a spot-price proxy; no advice or rumour exercised. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 5 open + 1 works note |
| Evidence log | [verification.md](verification.md) | probe inventory, artifact evidence, boundaries |

## Cross-cutting facts
- `PUBLISHED_ADVICE_SOURCES` (`engine/info-network.ts:53-134`) has eight sources; accuracy 0.55–0.9, bias 0.01–0.2, explicit `costCents` and `lagDays`. (**source-verified**)
- `adviceSalePriceMultiplier` (`engine/market-advice.ts:438-455`) bounds a fresh `topic:'price'` signal to `ADVICE_SALE_PRICE_CAP_BPS = 100` and is applied in `sell_spot` (`markets-tool-sell-spot.ts:568-575`). (**source-verified**)
- `seededBriefingRumours` (`info-network.ts:254-268`) is called from `tools/registry/observe.ts:318`; every `RumourItem` carries `stateChange:false`. (**source-verified**)
- Committed artifact: seeds 1/2/3 all `profitable:false`; all sales lenses are `marketLens` spot-price rows. (**committed-artifact**)

## Now-fixed since the prior sweep
- **Named suspect seam resolved:** published accuracy/bias/lag are no longer decorative. `get_advice` stages a lag-delayed request, `advanceAdviceNight` delivers a fidelity-scaled signal, and `sell_spot` applies a fresh persisted signal within a 1% cap. Probe: analyst source (accuracy 0.6, bias 0.1) produced value 650 with a coarse error band. (**source-verified** + **runtime-probed**)
- `infoAdviceToolEntries` and `infoValueToolEntries` are both registered in `tools/registry.ts:135-137`; no dead-tool claim retained. (**source-verified**)

# Gate 08 — Valued and refused correctly (potato)

Gate statement: every contract/specialty outlet consumes the same grade, blight and storability truth with no caller-label upgrade.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Sale schema carries lot id | `src/farmbench/tools/registry.ts#exportToolSchemas` |
| Registration/availability predicate | Contract-gated crops require contract mode | `src/farmbench/engine/timing-curves.ts#contractSettlementMode`, `#CONTRACT_GATED_CROPS` |
| Handler | Sale resolves persisted lot | `src/farmbench/runner/dispatcher.ts#invokeTool` |
| Engine mutation | Cure/storability and blight quality set persisted grade | `src/farmbench/engine/crop-quality.ts#potatoCureOutcome`, `#potatoBlightQuality`, `#potatoFieldCureForecast` |
| Scheduler/Night caller | Stored-quality advance already downgraded lot | `src/farmbench/engine/crop-quality.ts#advanceStoredCropQuality` |
| Persisted state | Grade, blight, storability persist | Lot state |
| Observation/alert | Pre-sale risk warns | Pre-sale risk view |
| Recovery action | Fallback at 0.8 factor, never premium | `src/farmbench/engine/timing-curves.ts#CONTRACT_FALLBACK_FACTOR` |
| Buyer/disposal gate | Discounts → settlement at processor, food-hub, CSA | `src/farmbench/engine/market-sale-paths.ts#GRADE_DISCOUNTS`, `#settledLotPriceCents`, `src/farmbench/engine/specialty-contracts.ts#SPECIALTY_PROGRAMME_TERMS` |
| Ledger/NAV settlement | Ticket posts once | Settlement ticket path |
| Gap | US No.1/No.2/sample bruise/blight refusal matrix not potato-explicit across all outlets | MISSING — potato No.1/No.2/sample refusal matrix |

Verdict: Partially functional
Evidence class: source-verified

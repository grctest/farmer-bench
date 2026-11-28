# Stage 11 — Failure modes and recovery

Forces each guard and checks rejection specificity and recoverability.

| Guard | Evidence | Class |
|---|---|---|
| Insufficient cash/capacity | `INSUFFICIENT_FUNDS`/`CAPACITY_EXCEEDED` (`postharvest.ts:452-454,439`) before mutation | source-verified |
| Wrong crop | `NON_ORNAMENTAL_LOT` (`:417-420`) | source-verified |
| Forged grade/price | caller keys ignored (`crop-animal-expansion.ts:104-111`, `market-channels.ts:689-699`) | source-verified |
| Warm/skipped cool | warm lot downgrades via `advanceFlowerQuality` (`crop-quality.ts:1040-1049`) | source-verified |
| Bouquet without input | `UNKNOWN_ID`/`INVALID_QUANTITY`/`NO_PROVENANCE` (`value-added-processing.ts:588-613,687-689`) | source-verified |
| Over-capacity batch | `CAPACITY_EXCEEDED` (`:644-653`) | source-verified |
| Stale shelf life | `EXPIRED_PRODUCT` via `gradedLotSaleGate` | source-verified |
| Rejected cull sale | **no guard** — cull sells at 0.65 haircut — FG-01 | source-verified |

**Trace:** every rejection returns unchanged `state`; enabling tools disclosed. No path mints cash/lots, duplicates a batch, upgrades a cull or strands bunches — except FG-01 permits a cull sale.
**Verdict:** PARTIAL — FG-01.

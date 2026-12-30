# Stage 8 — Products and quality grading

## Scope

Beef-calf at 150,000¢/head, cull-cow at 140,000¢/head, manure; a weaned calf
reaches a persisted grade; no caller can override weight, grade or price; the
sale gate blocks withdrawn/diseased premium animals.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Product catalog | `src/farmbench/catalog/data/products/livestock.json`: `beef-calf` base 150,000¢/head; `cull-cow` 140,000¢/head; `manure` kg basis. `animals.json` lists exactly these three under `products`. | source-verified |
| Grade from state | `livestock-processing.ts#calfCullGrade` derives A/B/C from persisted weight, BCS, welfare and marbling EPD; `#beefCarcassGradeForHerd` derives the graded-carcass ladder; `#calfPreSaleQuote` composes the pre-sale quote. | source-verified |
| Pre-sale calf grade | `get_calf_quote` (`tools/registry/quotes.ts:523`) calls `calfPreSaleQuote`; caller price/grade args are reported in `ignoredArgs`. *(This closes the prior "no pre-sale calf grade" caveat at source level.)* | source-verified |
| Processor acceptance | `livestock-processing.ts#processorDeliveryAcceptance` rejects clinical sickness, quarantine, withdrawal, welfare below 50, weight out of band, past slot, or booked capacity; returns a weighted `priceMultiplier`. | source-verified |
| No caller override | `process_livestock` ignores caller `weightKg`/`grade`/`avgWeightKg` and derives grade from persisted `herd`; `sellLivestockProduct` ignores the eight price keys in `PRODUCT_PRICE_ARGS`. | source-verified |
| Sale gate | `livestock-sale-gate.ts#livestockSaleGate` checks clinical sickness, standstill, quarantine, withdrawal, deadstock, movement certificate, and (broiler only) maturity before any cash/head change. | source-verified |
| Withdrawn / diseased | `saleGateForHerd` returns `WITHDRAWAL_BLOCKED`/`WITHDRAWAL_ACTIVE`; `herdQuarantined`/`clinicalSick` are persisted flags and every outlet calls the shared gate. | source-verified |
| Manure | `manureKg` is a herd property (stage 10); `manage_manure sell` and `apply_manure` are the outlets. | source-verified |

## Findings in this stage

- **F-07 (Medium)** — the sire weaning-weight growth EPD does not reach the
  live per-head growth path, so the grade/weight can only be shifted by the
  birth-weight and marbling EPDs (see stage 6).
- **F-05 (Low)** — `get_calf_quote` is not documented in `lat.md/tool-catalog.md`.

## Evidence matrix

| Gate | Result | Class |
|---|---|---|
| Exposed (grade/quote/sale tools) | pass | source-verified |
| Reachable | pass (needs a herd with weight/condition) | source-verified |
| Executed (grade derived; gate called) | pass | source-verified |
| Effective (grade changes settlement; gate blocks) | pass (price differs by grade/condition) | source-verified |
| Observable / recoverable (quote, reasons, enabling tool) | pass | source-verified |
| Settled / durable (grades stamped on lot; sale priced from it) | pass | source-verified |
| Repeatable | not probed | — |

**Stage outcome:** source-verified as implemented.


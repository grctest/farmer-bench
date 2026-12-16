# Gate 8 - Valued and refused correctly

Prompt `01-beef-cow-calf` | Evidence: **source-verified**; no runtime probe authorized.

Trace tuple:

- **Sale/processing tools**: `manage_livestock action=sell`; `cull_livestock`;
  `send_to_processing`; `manage_livestock action=auction`; product sale through
  `sellLivestockProduct`.
- **Gate**: `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` checks clinical
  sickness, arrival standstill, quarantine (disease and bought-in), material-vector episodes,
  standstill radius/control zone, withdrawal, deadstock, certificate and broiler maturity; the
  code set is `#LIVESTOCK_SALE_GATE_CODES` and each code maps to `#livestockSaleEnablingTool`.
- **Grade/value**: `src/farmbench/engine/livestock-processing.ts#calfCullGrade`,
  `#calfPreSaleQuote`, `#cullSettlementCents`, `#auctionSale`; beef cull class from
  `src/farmbench/engine/livestock-cohorts.ts#cullClassForHerd`; thin-cull pricing via
  `src/farmbench/engine/market-sale-paths.ts#gradeMultiplier`.
- **Caller labels**: sale price/grade aliases are echoed as ignored
  (`PRODUCT_PRICE_ARGS`, `IGNORED_MOVEMENT_CLEAR_FLAGS` such as `withdrawalCleared`).
- **Gap**: the beef cull class ignores disease, health and lameness (FB-01), so a sick cow can
  quote as `prime`; the withdrawal/quarantine gate still blocks the sale itself.

Result: **PASS with caveat** - refusal consumes persisted truth; cull classification is incomplete.

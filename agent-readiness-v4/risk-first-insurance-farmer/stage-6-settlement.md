# Stage 6 — Settlement

**Current state: works.**

`settleDuePreventedPlanting`, indemnity/appeal payment, `get_fsa_payment`, liquidation priority and debt discharge are wired. `insuranceSettlementNight` uses the stored RMA harvest price (`src/farmbench/engine/finance/insurance-night.ts:11,124`); `coverageVoidForFilings` withholds indemnity for missing/late coverage filings (`:192`); `insolvencyRecovery` composes `isInsolvent`/`liquidationPriority`/`debtDischarge` and feeds terminal settlement (`src/farmbench/engine/scoring.ts:759`). No settlement-stage crash or mint was found. Source-verified, runtime not re-probed.

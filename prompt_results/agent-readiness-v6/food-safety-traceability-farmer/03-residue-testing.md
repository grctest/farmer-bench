# Stage 3 - Residue testing

**Verdict: Executed/Effective in source with one economic gap (Medium: fine skipped when cash-poor).**

Two layers exist: the read-only safety status (stage 1) and the seeded buyer test embedded in the sale path plus the paid lab service. Outcomes are seeded by `(productId, lotId)` on a phase-stable coordinate, so retrying the same lot does not re-roll the draw, and persisted results are returned on replay.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `run_residue_test` / `cancel_residue_test` / `clear_honey_residue` | `src/farmbench/tools/registry/food-safety-residue-lab.ts#foodSafetyResidueLabToolEntries` | source-verified |
| Exposed | buyer test inside `sell_product` / live-animal sale | `registry-livestock-sales.ts:809`, `markets.ts:1026`, `livestock-sale-gate.ts#livestockResidueTest` (`:191`) | source-verified |
| Reachable | lab needs an existing lot of a residue-tested product | `UNKNOWN_LOT`, `VALIDATION_ERROR` for non-tested product (`food-safety-residue-lab.ts:84-97`) | source-verified |
| Executed | selection and outcome | `residueTestRequired` (`food-safety.ts:49`), `residueTestOutcome` (`:200`), `residueTestAcrossLots` (`:301`) | source-verified |
| Effective | risk from withdrawal | `WITHDRAWAL_RESIDUE_RISK = 0.65`, `BASELINE_RESIDUE_RISK = 0`, `UNTRACEABLE_FOREIGN_MATTER_RISK = 0.2` (`food-safety.ts:191-194`) | source-verified |
| Effective | stable draw | `rngPhaseCoordinate(0,'stable',kind, productId:lotId)` + `uniform(seed,'events',0,...)` (`:228-243`) | source-verified |
| Effective | persisted replay | `withPersistedResidueResults` (`:355`), early return on `persisted.tested` (`:211`) | source-verified |
| Observable | risk %, fine, failing lot ids | `ResidueTestResult.riskPct/fineCents`, `ResidueLotTestOutcome.failedLotIds`; `get_residue_status` (`quotes.ts:818`) is the non-mutating preview | source-verified |
| Settled | fine + violation + buyer standing | `registry-livestock-sales.ts:831-921`; `RESIDUE_TEST_FINE_CENTS = 30_000` (`food-safety.ts:180`); lab fee `RESIDUE_TEST_FEE_CENTS = 1_500` (`:188`) | source-verified |
| Recoverable | retry is non-destructive; persisted result keeps the same answer | early-return path (`food-safety.ts:211`); `cancel_residue_test` returns `ALREADY_TESTED` rather than erasing | source-verified |
| Economic | fine posts only when cash covers it | `registry-livestock-sales.ts:847-867`, `food-safety-residue-lab.ts:196-210` | source-verified |
| Runtime | seeded draw realised in a run | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Product selection is a static authority, not caller opt-out | `RESIDUE_TESTED_PRODUCTS` + `processed_*` (`food-safety.ts:49-53`) | source-verified |
| Same lot retried returns the same outcome | stable coordinate (`:228-243`) and persisted result (`:211`) | source-verified |
| A contaminated second lot cannot hide behind a clean first lot | `residueTestAcrossLots` filters `quantity > 0` and aggregates failures (`:301-352`) | source-verified |
| Failed test rejects the sale, records a violation and drops buyer standing by 10 | `registry-livestock-sales.ts:840-918` | source-verified |
| Fine is once-per product/lot/year via ledger once-key | `residueFineOnceKey` (`:469`), `hasLedgerOnceKey` (`:837`) | source-verified |
| Caller cannot self-certify a lab result | `FORBIDDEN_RESULT_ARGS` echo (`food-safety-residue-lab.ts:20-31`) | source-verified |
| Untraceable lots face a foreign-matter risk | `traceable: traceabilityComplete(lot)` (`:330`) | source-verified |
| `clock` input to `residueTestOutcome` is unused | `food-safety.ts:200-269` never reads `input.clock` | source-verified |

## Gaps

- **FS-03 (Medium):** when cash is below the fine, no fine and no payable is posted (`registry-livestock-sales.ts:847-867`; the lab path at `food-safety-residue-lab.ts:196-210` mirrors it). The violation is still recorded, but the priced penalty disappears if the agent spends cash first. Compare `postEvasionFine`, which posts `accounts_payable` for the unpaid part (`livestock-sale-gate.ts:391-412`).
- **FS-06 (Low):** `residueTestOutcome` accepts `clock` but never reads it (`food-safety.ts:200-269`) - schema/documentation drift; no behaviour depends on it.
- Multi-lot sale reports the aggregate fine but posts only the first failing lot's fine (`registry-livestock-sales.ts:843` vs `:346-349`). Noted, not counted: the once-key is per first failing lot and the sale is rejected.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.

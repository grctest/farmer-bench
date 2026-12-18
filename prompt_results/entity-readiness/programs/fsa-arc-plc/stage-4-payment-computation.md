# Stage 4 — Payment computation (`arc_plc`)

**Verdict: Partially functional.** ARC and PLC payments are integer-cent computations from persisted base acres, APH, FSA benchmark funds and the market spot, with the published 85%/86%/10% factors. A caller cannot supply the final payment amount, but it *can* supply the ARC benchmark price (FA-01), and the payment limit is applied per crop (FA-02). Evidence: **source-verified**; no runtime probe.

## Persona frame

Seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed).

## Claim / evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| `arcPaymentCents` uses 86% guarantee and 10% benchmark cap | `programs.ts#arcPaymentCents:423-443` (`:432-438`) | source-verified | Effective |
| `FSA_BASE_ACRE_FACTOR_PCT = 85` applied to base acres | `programs.ts:327`, `#arcPaymentCents:439-441`, `#plcPaymentCents:405-410` | source-verified | Effective |
| Integer cents, non-negative assertions | `programs.ts#arcPaymentCents:424-431`, `#plcPaymentCents:395-400`; `assertProgramNonNegative:890-895` | source-verified | pass |
| Payment derived from persisted base acres (never caller-supplied payment) | `postFsaArcPlc:1587,1636-1692`; helpers have no payment amount input | source-verified | pass |
| Benchmark validated against state-backed yields | `programs.ts#validateArcBenchmarkAgainstState:1395-1419`, `#arcReferenceYieldFor:1334-1354`; `postFsaArcPlc:1649-1669` | source-verified | pass for yield; **price unguarded (FA-01)** |
| Payment cap applied per crop | `programs.ts#plcPaymentCents:399,411`, `#arcPaymentCents:430,442`, crop loop `:1533-1545` | source-verified | **fail (FA-02)** |
| Missing/zero spot maximizes payment | `postFsaArcPlc:1632-1644,1687-1691`; `fsa.ts:106-107,162-177` | source-verified | **fail (FA-09)** |
| Sequestration netting is state-derived | `postFsaArcPlc:1694-1696`; `calibrated-finance.ts#fsaNetPaymentCents:315-317` (5.7%) | source-verified | pass |
| `postFsaArcPlc` withholds on standing-crop spot check | `postFsaArcPlc:1555-1593`; `FSA_SPOT_CHECK_CODE:311`; `#acreageSpotCheck:1748-1796` | source-verified | pass |
| `postFsaArcPlc` withholds on unclosed documents | `postFsaArcPlc:1615-1631`; `fsaDocumentClosureReady:826-840`; `close_program_documents` precedes payment | source-verified | pass (year-scope FA-04) |
| `fsaReceivableValuation` is advisory only | `programs.ts#fsaReceivableValuation:456-487`; `finance.ts#get_fsa_payment:1825+` (`payable:false`) | source-verified | pass |

## Complete trace

- **Public tool / action & exact schema.** There is **no** agent tool that sets or supplies a payment amount. The two inputs to the ARC computation are produced by `record_arc_benchmark` (`finance-filings.ts:207-295`, domain `finance`, phase `M/A/E`, generated schema incl. `crop`, `yields`, `price`/`priceCentsPerBu`) and persisted by `apply_grant`/`file_acreage_report`/`close_program_documents`. The read side is `get_fsa_payment` (`finance.ts:1825`, domain `finance`, action `get_fsa`, phase `*`) with `payable:false`; `get_programs` (`observe.ts:1304`) embeds `fsaPaymentReadout`.
- **Registration / availability predicate.** All single-registered, no `available`/`prerequisite`; see Stages 1–3.
- **Handler.** At Night `postFsaArcPlc` builds the election map (`:1518-1529`), skips already-paid crops (`:1534-1554`), rechecks eligibility and filed acreage (`:1555-1586`), computes planted evidence (`fsaPlantedAcresForCrop:1165-1196`) and runs `acreageSpotCheck` with `FSA_ACREAGE_SPOT_TOLERANCE_PCT` (`:1588-1593`). It gates on `fsaDocumentClosureReady` (`:1615-1631`). PLC uses `FSA_PLC_REFERENCE_CENTS[crop]`, APH and the market spot through `plcPaymentCents` (`:1636-1645`); ARC reads `programsState.funds['fsa_arc_benchmark_<crop>']`, validates base-history yields, and calls `arcPaymentCents({baseAcres, benchmarkRevenueCentsPerAcre: benchmark, actualRevenueCentsPerAcre: spot*aph})` (`:1647-1692`). Gross is netted by `fsaNetPaymentCents` (`:1694-1696`).
- **Engine mutation.** `arcPaymentCents`/`plcPaymentCents` are pure functions; the only state mutation is in Stage 5 (ledger posting + `fsa_paid:` marker). Benchmark recording mutates `programsState.funds` and `applications` (`finance-filings.ts:267-282`).
- **Scheduler / Night caller.** `postFsaArcPlc` invoked from `lending-night.ts#settlementSweepsNight:129`, itself called by `finance-system.ts:183` in the Night composer.
- **Persisted state & invariants.** `programsState.funds['fsa_arc_benchmark_<crop>']`, `fsa_arc_history_years_<crop>`, `arc_base:<crop>:<year>:<yield>`, `programs.aph`, `programs.baseAcres`, market close. Ledger once key `fsa-arc-plc-payment:<year>:<crop>` and `fsa_paid:` marker are the single-posting guards (Stage 5).
- **Observation / alert.** `get_fsa_payment` returns `fsaPaymentReadout` with `grossPaymentCents`, `sequestrationCents`, `paymentCents`, `verification` and `arcBenchmarkValidation` (`finance.ts:1871-1925`, `fsa.ts:121-186`); `get_programs` embeds the same payment object (`observe.ts:1332-1345`). Withhold reasons are specific: `ARC_BENCHMARK_INVALID`, `FSA_BENCHMARK_MISSING`, spot-check code, `FSA_DOCUMENTS_INCOMPLETE`, `ACREAGE_REPORT_LATE`.
- **Ledger / NAV settlement.** Computation only; posting in Stage 5. `fsaReceivableValuation` haircuts the un-due receivable for advisory NAV (`programs.ts:456-487`); no double count because value enters NAV through cash at posting.
- **Exact source symbols.** `programs.ts#arcPaymentCents`, `#plcPaymentCents`, `#FSA_BASE_ACRE_FACTOR_PCT`, `#ARC_REVENUE_GUARANTEE_PCT`, `#ARC_MAX_PAYMENT_PCT`, `#FSA_PAYMENT_LIMIT_CENTS`, `#FSA_SPOT_CHECK_CODE`, `#postFsaArcPlc`, `#validateArcBenchmarkAgainstState`, `#recordArcBenchmark`, `#fsaReceivableValuation`, `#acreageSpotCheck`; `calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS`, `#fsaNetPaymentCents`; `finance-filings.ts#record_arc_benchmark`; `fsa.ts#fsaPaymentReadout`.
- **Evidence class.** Source-verified; committed-artifact only for the published provider key set; no runtime evidence.

## Gates

- **Exposed / Reachable:** pass — no callable "set payment" tool exists; all inputs come through registered tools.
- **Executed:** pass — pure helpers are called from the Night path with persisted inputs.
- **Effective:** partial — correct 85/86/10 arithmetic and yield validation, but caller-controlled price (FA-01) and per-crop cap (FA-02) defeat the published authority.
- **Observable / recoverable:** partial — specific withhold codes exist; zero-spot case is silent (FA-09).
- **Settled / durable:** see Stage 5.
- **Repeatable / economical:** not verifiable (no run); economics partially exploitable in source.

Open findings: FA-01 (High), FA-02 (High), FA-09 (Low). Cross-stage: FA-04 (Medium).

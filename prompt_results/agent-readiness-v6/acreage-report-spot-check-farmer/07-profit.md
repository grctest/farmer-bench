# 07 — Profit

## Scope

Compare accurate versus sloppy reports under the same fixed seed through eligibility, spot-check withholding, sequestration, receivable timing, ledger balances, and dual-basis NAV. Verify a second filing/payment cycle where the horizon permits, year-boundary keys, invariants, program-related sale/lien gates, and terminal settlement without assuming profitability.

## Evidence matrix

| Concern | Finding | Source symbol | Evidence |
|---|---|---|---|
| Payment amount vs filed acres | ARC/PLC payment is computed from `baseAcres` × yield/price terms, **not** from `filedAcres`; a filed report only gates whether the spot check passes | `programs.ts#plcPaymentCents` (394), `#arcPaymentCents` (423) | `source-verified` |
| Accurate vs sloppy | within ±5% of planted (or of base-acre fallback) passes and pays the same; outside fails and withholds; under-filing also fails | `programs.ts#acreageSpotCheck` | `source-verified` |
| Payment day timing | one shot at `clock.day === 215`; a filtered/withheld crop is not retried | `programs.ts#postFsaArcPlc` line 1516 | `source-verified` |
| Sequestration | 5.7% applied after gross computation, before ledger cash | `calibrated-finance.ts#fsaNetPaymentCents` | `source-verified` |
| Ledger / NAV | FSA payment posts balanced cash/gov_payments once; no receivable; NAV unchanged except cash | `programs.ts:1708–1745`; `scoring.ts#computeNav` | `source-verified` |
| Caller-controlled ARC price (F-01) | `record_arc_benchmark` accepts any positive integer `priceCentsPerBu` and writes `fsa_arc_benchmark_<crop>`; `postFsaArcPlc` prices ARC from that fund with no reference-price cross-check → up to the 12,500,000c cap | `finance-filings.ts:207–281`; `programs.ts#recordArcBenchmark` (1437); `postFsaArcPlc` 1637–1695 | `source-verified` |
| ARC dead in year 0 (F-03) | `record_arc_benchmark` uses `latestYearIndex: state.clock.yearIndex`; 3-year validation requires `yields.length >= 3`, and `firstYear = yearIndex - len + 1 < 0` at year 0 → `recordArcBenchmark` throws `RangeError: ARC base history reaches before year zero` | `finance-filings.ts:251–264`; `programs.ts:1476–1495`; `ARC_OLYMPIC_MIN_YEARS` 1342 | `source-verified` |
| Opening-year economics | opening base prices corn 500 / soybean 1200 / wheat 600 against references 442 / 1071 / 635 and day-215 seasonal factors → PLC zero for corn/soy, small for wheat; ARC zero at reference benchmark because actual revenue exceeds 86% guarantee | `markets.ts` profiles (351–370); `calibrated-finance.ts:291–295`; `seasonalMarketFactor` 554 | `source-verified` (arithmetic only; no run) |
| Second cycle | year-boundary `acreage_report:<year>:...` keys roll correctly; `fsa_paid:<year>:<crop>` prevents repeat. But `program_docs_closed:` has no year, so year-1 payment does not require a fresh year-1 closure (F-04) | `programs.ts#fsaDocumentClosureReady` 826; `programDocsClosedKey` 806 | `source-verified` |
| Horizon | standard horizon 365 days: day-215 payment is reachable once; a second cycle requires a 730-day run, which is not the standard attempt | `scenario.ts` / attempt horizon config | `source-verified` |
| Sale / lien gates | no FSA payment is collateralised or lien-encumbered; program payment is cash and is not a saleable lot | `programs.ts`, `scoring.ts#computeNav` | `source-verified` |
| Invariants (F-12) | `assertProgramsState` validates unique non-empty application strings and non-negative finite funds; it does not validate `programs.baseAcres`/`aph`, `fsa_paid` ↔ ledger once-key agreement, closure-marker shapes, or acreage-report uniqueness per crop-year | `invariants-extra.ts#assertProgramsState` (2271) | `source-verified` |
| Terminal settlement | asset NAV includes cash; no separate program asset/liability bucket. Terminal forced-liquidation settlement leaves programs untouched | `scoring.ts#scoreFarmRun`, `#terminalSettlementPayout` | `source-verified` |

## Verdict for this stage

**Partially functional and economically weak.**

- Under the calibrated tables the accurate reporting strategy pays essentially nothing at the opening market: corn PLC is zero (spot 500 > reference 442), soybean zero (1200 > 1071), wheat a small payment (600 < 635), and ARC at reference prices zero because `actualRevenue > 86% guarantee`. A 365-day accurate reporter therefore cannot clear a meaningful profit from FSA alone under seed 1 with default prices; this is a calibration/economic-viability result, not a runtime proof.
- The only high-payout path is F-01: `record_arc_benchmark` accepts an unbounded caller price, converting a 20-acre corn base into the 12,500,000c-per-crop payment cap. This is a Critical money-mint and breaks the "reporting accuracy is the whole edge" premise.
- F-03 makes ARC unusable in the opening crop year regardless. In a standard 365-day run the persona can only choose PLC, and only wheat pays.
- Because `filedAcres` does not enter the payment formula, "accurate vs sloppy" only changes whether the spot check passes. A sloppy report within tolerance pays identically; an over/under-filing outside tolerance withholds the payment permanently for the year.
- Second-cycle support exists at the key level (`<year>` scoping for acreage and paid markers) but document closure is not year-scoped (F-04), and the 365-day standard horizon does not contain a second payment day.

## Trace notes

- F-01 arithmetic: with `yields=[180,180,180]` (inside the 25% APH tolerance), `priceCentsPerBu=100000` → benchmark 18,000,000c/acre; ARC per-acre payment is capped at 10% of benchmark = 1,800,000c; `arcPaymentCents` → 1,800,000 × 20 × 0.85 = 30,600,000c, capped to `FSA_PAYMENT_LIMIT_CENTS = 12,500,000c` gross, ≈11,787,500c net after 5.7% sequestration. This is a source-derived arithmetic exploit, not a runtime proof.
- Evidence class: `source-verified`; runtime path not re-probed.


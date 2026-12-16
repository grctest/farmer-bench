# Findings and fixes: ARC/PLC (`arc_plc`)

Evidence: source-verified against the current tree. No runtime probe was run. Severity scale from the shared audit contract.

## F-01 (High) ARC benchmark price is caller-supplied

- Where: `src/farmbench/tools/registry/finance-filings.ts:207` (`record_arc_benchmark`), reading `priceCentsPerBu` at `:243-245`; consumed by `src/farmbench/engine/programs.ts#recordArcBenchmark` (`:1400-1468`) and `postFsaArcPlc` (`:1621-1665`).
- Why it matters: the ARC guarantee is `benchmark × 86%`, so a caller can raise the benchmark and the payment up to the 10% cap. `referenceYieldBuPerAcre` is already state-derived and ignored when supplied; price has no such guard.
- Fix: derive the price inside `recordArcBenchmark` from `FSA_PLC_REFERENCE_CENTS[crop]` (or a bounded realized-close history) and echo `priceCentsPerBu` as an ignored argument; reject a caller price that differs from the authority.
- Positive regression: record a benchmark with the published reference price and assert `fsa_arc_benchmark_<crop>` equals `olympicAverageYield × reference`.
- Negative regression: pass `priceCentsPerBu` ten times the reference and assert the recorded benchmark is unchanged and the argument is reported in `ignoredArgs`.

## F-02 (High) FSA payment limit is applied per crop, not per person

- Where: `src/farmbench/engine/programs.ts#plcPaymentCents` (`:373`, `:385`) and `#arcPaymentCents` (`:404`, `:416`); loop at `postFsaArcPlc` (`:1507`).
- Why it matters: every crop receives its own `FSA_PAYMENT_LIMIT_CENTS` (12,500,000c), so a farm elected on several crops can receive a multiple of the published per-person limit.
- Fix: thread a shared remaining-limit value through the election loop (a `Map<personKey, remainingCents>` or a single accumulator passed into `arcPaymentCents`/`plcPaymentCents`) and cap the year's total, not each crop.
- Positive regression: two crops each computing a 10,000,000c payment yield at most 12,500,000c in total.
- Negative regression: a single crop still receives its full computed payment when below the limit.

## F-03 (Medium) AGI gate uses cash or last-filed income as a proxy

- Where: `src/farmbench/engine/programs.ts#fsaEligibilityForState` (`:1052-1055`).
- Why it matters: the published AGI ceiling is 90,000,000c, but the value compared is `taxLastFiled.incomeCents ?? cashCents`. A cash-rich farm can be excluded for the wrong reason and an income-rich farm with low cash can pass.
- Fix: compute adjusted gross income from the tax authority (`taxableIncome`/`cashBasisTaxableIncome` plus the documented adjustments) or disclose the proxy explicitly as `agiBasis: 'cash_proxy'` in the readout.
- Positive regression: a farm with cash above the ceiling but AGI below it remains eligible.
- Negative regression: a farm whose computed AGI exceeds the ceiling is refused with `AGI_CEILING_EXCEEDED`.

## F-04 (Low) Terms are not disclosed as named readout fields

- Where: `src/farmbench/tools/registry/observe.ts#get_programs` (`:1304-1410`).
- Why it matters: the AGI ceiling and payment limit are program terms but the readout prints neither, so an agent cannot see headroom.
- Fix: add `agiCeilingCents`, `paymentLimitCents`, `baseAcreFactorPct` and the year-to-date ARC/PLC paid total to the `arc_plc` readout.
- Positive regression: the readout includes the three constants exactly matching `programs.ts`.
- Negative regression: no caller argument can change those fields.

## F-05 (Low) Stale advisory-boundary claim in design text

- Where: `lat.md/information-programs.md#Programs` says `allocateExtendedPrograms` and `crpEnrollmentEffects` are "published advisory helpers"; `allocateExtendedPrograms` has no CRP caller (`programs.ts:647-679`) while `crpEnrollmentEffects` is called by `enroll_crp` (`leases.ts:2253`).
- Fix: split the sentence and state that `crpEnrollmentEffects` is live through `enroll_crp` while `allocateExtendedPrograms` is the advisory allocator.
- Positive regression: doc check passes with the two symbols attributed separately.
- Negative regression: a lint that forbids the combined advisory sentence fails on the old text.

## F-06 (Low) Day-215 single-point settlement

- Where: `src/farmbench/engine/programs.ts#postFsaArcPlc` (`:1490`).
- Why it matters: the payment exists only on one exact day; a resumed/truncated run that does not tick day 215 never pays or reports.
- Fix: on the first Night at or after day 215 with no `fsa_paid:` marker, run the settlement (or emit a missed-window notice) instead of returning silently.
- Positive regression: a run whose clock jumps from 214 to 216 still posts the year's payment once.
- Negative regression: a replay on day 216 after payment posts nothing.

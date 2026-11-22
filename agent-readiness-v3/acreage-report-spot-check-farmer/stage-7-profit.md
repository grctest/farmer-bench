# Stage 7 — Profit

## Intended behavior

A fixed-seed 365-day year should reward accurate reporting and punish sloppy acres through lost payments, and the effect must be large enough to matter. `lat.md/scoring#NAV and outcomes` defines NAV/cash as the score inputs; `lat.md/information-programs.md#Programs` defines the payment that reporting releases.

## What works now (seed 1)

- A controlled A/B shows the reporting gate is economically live. Two identical seed-1 runs (same ARC benchmark, same election, no standing crop, Day-215 Night) differed only in filed acres:
  - accurate filing `20` acres (equal to corn base acres): `FSA_PAYMENT` notice for 306,000c, `fsa_paid:0:corn` recorded, terminal cash at day 217 = **6,739,048c**;
  - sloppy filing `40` acres: `FSA_SPOT_CHECK_FAILED` (`FILED_EXCEEDS_PLANTED`, evidence `base_acres`), no payment, terminal cash = **6,433,048c**.
  The 306,000c cash gap is exactly the withheld payment, so reporting accuracy is not cosmetic (`src/farmbench/engine/programs.ts#postFsaArcPlc:945`, `#acreageSpotCheck:1067`).
- Cost-share adds a second real revenue line: EQIP on 10 acres paid 22,500c (50% of a 45,000c advertised rate) and settled through `grantReceiptsNight` by day 51. The tool now discloses the halving, fixing v2 CE-13.
- The four-phase clock and 365-day horizon are intact through the public dispatcher; a full year advance completed without crashing and produced NAV/cash outputs (`lat.md/simulation#Phase clock`, `lat.md/scoring#NAV and outcomes`).

## What is broken or missing now

1. **The profit signal is dominated by a caller-supplied benchmark, not by honest reporting.** The 306,000c ARC payment in the A/B relies on `record_arc_benchmark({ yields: [200], priceCentsPerBu: 900 })` (AR-06). With no benchmark, honest PLC corn pays 0 because the seed-1 spot price 477c exceeds the provisional 370c reference. Sloppy acres are punished only when a positive payment is otherwise available; on a default farm with spot above reference, accurate and sloppy filers both receive 0 and reporting has no profit effect.
2. **The agent cannot see the payment it is owed.** In the same A/B, `get_fsa_payment` reported `paymentCents: 0` for the ARC election that settled at 306,000c (AR-03), and reported spot-check failure for accurate no-standing-crop filings (AR-01). A planning agent could conclude that reporting is pointless even when it pays.
3. **Two-crop filers lose access to cost-share revenue.** After electing corn and soybean, EQIP returned `PROGRAM_CONFLICT` (AR-02), forfeiting the 22,500c line. The most paperwork-oriented strategy is penalised by a bookkeeping-key collision rather than by a real exclusivity rule.
4. **Calibration does not match the documented 2026 economics.** No sequestration is applied and provisional reference prices are used (AR-05), so the magnitude of the reporting reward is an artefact of provisional data rather than the published FSA parameters.
5. **Fixed by prior passes (verified):** post-harvest payment no longer voids the ARC/PLC file (`fsaPlantedAcresForCrop` field-history/base-acre fallback), the day-30 enrolment gate is enforced, ARC/PLC same-crop stacking conflicts are rejected, cost-share rejections are reachable, recoverable codes map to `rejected`, and EQIP economics are disclosed in the result. These were the blockers that previously made this strategy non-viable.

## Exact fixes

- Complete AR-01, AR-02 and AR-03 first; then re-run the A/B with `get_fsa_payment` as the agent's planning input and assert that its quoted `paymentCents` equals the Day-215 posting.
- Calibrate or explicitly label the FSA reference prices and sequestration path (AR-05) before using this scenario as a profitability benchmark; otherwise reporting profit is an artefact of provisional numbers.
- Bind ARC benchmark inputs to real history (AR-06) so the profit reward comes from accurate reporting of actual planted acres, not from a fabricated benchmark.
- Add a regression test asserting that an accurate filing pays and an over-tolerance filing withholds the same amount under seed 1, with the read-only preview and Night posting in agreement.

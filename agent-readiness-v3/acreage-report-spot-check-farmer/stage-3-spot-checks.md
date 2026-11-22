# Stage 3 — Spot checks

## Intended behavior

A filed report is spot-checked against standing/planted acres with a published tolerance before payment. `lat.md/information-programs.md#Programs` names `acreageSpotCheck` and `FSA_ACREAGE_SPOT_TOLERANCE_PCT`; `lat.md/finance.md#Lifecycles and reports` and `lat.md/finance-night.md#Transfers and compliance` describe the Night posting that consumes the result.

## What works now (seed 1)

- The math is correct and published: `FSA_ACREAGE_SPOT_TOLERANCE_PCT = 5` (`src/farmbench/engine/programs.ts#acreageSpotCheck:1067`, constant at line 585). Variance is `abs(filed - planted) / planted`, rounded to two decimals, and passes at `<= 5`. Probe with a standing 40-acre corn crop: filed 40 gave `variancePct: 0`, `OK`; filed 42 gave `5`, `OK`; filed 43 gave `7.5`, `FILED_EXCEEDS_PLANTED`. Zero planted acres yields `PLANTED_ACRES_MISMATCH` with 100% variance.
- The settlement gate is real. `postFsaArcPlc` (`src/farmbench/engine/programs.ts#postFsaArcPlc:945`) picks evidence via `fsaPlantedAcresForCrop` — standing crop, then same-year field history, then `programs.baseAcres` (`programs.ts:704-741`) — and withholds payment plus emits `FSA_SPOT_CHECK_FAILED` when the check fails (`programs.ts:971-992`). This directly fixes v2's "harvest voids payment" finding.
- A/B probe (no standing crop, ARC benchmark set): accurate 20-acre filing (equal to base acres) paid `306000c` at Day-215 Night with notice `FSA_PAYMENT`; inflated 40-acre filing was withheld with `FSA_SPOT_CHECK_FAILED ... (evidence base_acres)` and no payment. Terminal cash at day 217 was 6,739,048c vs 6,433,048c — a 306,000c difference. Accuracy pays; sloppy acres lose the payment.
- `acreageSpotCheck` is also used by the read-only `get_fsa_payment` tool (`src/farmbench/tools/registry/finance.ts#get_fsa_payment:1108`, check at 1217) so an agent can see tolerance math in a response.

## What is broken or missing now

1. **AR-01 (HIGH): the readout uses a different evidence source than settlement.** `get_fsa_payment` computes `plantedAcres` by summing `field.cropStand` only (`src/farmbench/tools/registry/finance.ts:1181-1187`); it never calls `fsaPlantedAcresForCrop`. Probe: after electing PLC corn and filing an accurate 20-acre report with no standing crop, `get_fsa_payment` returned `ACREAGE_SPOT_CHECK_FAILED`, `plantedAcres: 0`, `variancePct: 100`, while Day-215 settlement (base-acre fallback) would accept that same filing. Conversely, the ARC probe with filed 40 and standing 40 passed in the readout, but a no-standing accurate filing is falsely condemned.
2. **AR-01 (cont.): the check fires without being requested.** `spotCheckRequested = input['spotCheck'] === true || filed !== null` (`finance.ts:1188-1189`). Any filed report forces the check branch, so a plain `get_fsa_payment` call returns a spot-check failure instead of a payment quote. Probe: with a filed report and no standing crop, both `get_fsa_payment` with and without `spotCheck: true` returned `ACREAGE_SPOT_CHECK_FAILED`.
3. **The tool's failure code is not the settlement notice code.** The tool returns `ACREAGE_SPOT_CHECK_FAILED` (`finance.ts:1225`); settlement emits a notice `FSA_SPOT_CHECK_FAILED` (`programs.ts:986`). An agent grepping notices for the tool's code will find nothing.
4. **Payment-day visibility is delayed.** The Day-215 posting runs in Night (`src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight:92`), so a morning read on day 215 still shows no payment (probe: no FSA notices or paid key at day 215 morning). The agent needs one more advance to observe settlement.

## Exact fixes

- In `src/farmbench/tools/registry/finance.ts#get_fsa_payment`, replace the local standing-crop sum (lines 1181-1187) with the same helper used by settlement: `fsaPlantedAcresForCrop(state, crop, state.clock.yearIndex)`, and return its `source` (`standing` / `field_history` / `base_acres`) in `data`. This makes preview and settlement agree.
- Make the spot check opt-in: set `spotCheckRequested = input['spotCheck'] === true`, and use a separate always-on `acreageSummary` field to surface filed/evidence/variance. Remove the `filed !== null` trigger.
- Emit one canonical code (or explicitly alias the two) and include the evidence `source` in both the tool result and the `FSA_SPOT_CHECK_FAILED` notice data.
- Surface the day-215 payment as a scheduled item or an `Observation` deadline so the agent can plan before Night, rather than only seeing it after settlement.

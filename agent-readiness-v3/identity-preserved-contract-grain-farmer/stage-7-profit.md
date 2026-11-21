# Stage 7 - Profit over a fixed-seed 365-day year

## Intended behavior

A fixed-seed contract-grain year should be a closed, learnable strategy: sign a programme, order approved/refuge-compliant seed, plant barley to protein spec, clean out, harvest a `malting` lot, settle it, and finish the 365-day horizon with the premium realised in cash above cleanout and compliance costs. `README.md:3-7` is explicit that the benchmark is not yet a proven-playable scored benchmark; `lat.md/agent-readiness#Agent readiness audits` records the still-open profitability/calibration gap; `lat.md/enterprise-economics` frames the fixed-cost problem.

## What works now

- The per-event economics are real: a 1,000 bu in-spec malting lot pays 750,000c and a feed lot 560,000c (stage 6 probes), a saved-seed breach costs 50,000c, a sprayer cleanout costs 4,000c, and a missed delivery window lowers standing. The premium-to-cash path that v1 found broken is fully repaired.
- A `malting_contract_year` driver ID now exists in `LIFECYCLE_DRIVERS` and is registered in the validity/calibration machinery (`src/farmbench/runner/lifecycle-drivers.ts:45, 137, 265, 663`). Probe: `runLifecycleDriver('malting_contract_year', '1', 365)` runs 1,460 ticks, outcome `completed`, 365 chores ok / 0 rejected.

## What is broken or missing now

- **F-10 (High, still-open): no closed, profitable contract year.** The `malting_contract_year` driver is a thin coverage probe: its only action is `get_field_status {fieldId:'F-001'}` every day (`src/farmbench/runner/lifecycle-drivers.ts:663-667`). It does not sign a programme, plant barley, manage protein, clean out, harvest a malting lot, or settle a premium. Seed 1 ends at 21,178,013c NAV vs 26,586,000c opening - a 5,408,987c loss. The driver's band is `minTerminalNavRatio: 0.3` with `basis: 'provisional-interim'` (`src/farmbench/runner/lifecycle-drivers.ts:265`), which permits a 70% NAV loss and is not a profitability floor.
- The generic published reference is still negative at every seed: seed 1 -5,634,594c, seed 2 -5,100,325c, seed 3 -4,928,778c (`docs/reference/scripted-year-baseline.json:9-44`). `scripts/check-reference-year.ts:40-49` checks recorded `profitable` values for drift but imposes no floor. `README.md:3-7` and `lat.md/agent-readiness#Agent readiness audits` confirm fixed-cost/yield calibration is still pending external economic data.
- No contract-grain result is scored separately from the generic run, so even a well-played specialty season cannot be distinguished from a losing generic one in the baseline.

## Exact fixes

1. Replace the `malting_contract_year` body (`src/farmbench/runner/lifecycle-drivers.ts:663-667`) with a real public-tool loop: `sign_specialty_contract(malting_barley)`, file the five documents, `order_input(seed-barley)` with purity/refuge, `plant_field` + fertilise at a rate from `get_malting_n_guidance`, `manage_sprayer register/clean`, `harvest_field`, `sample_lot`, `settle_specialty_contract(contractId)`, then assert a positive cash premium and an in-spec grade in the driver result.
2. Add a profitability floor for that driver in `scripts/check-reference-year.ts` (e.g. require `profitCents > 0` or `terminalNavCents > openingNavCents`) and raise `minTerminalNavRatio` above 1.0 for it in `src/farmbench/runner/lifecycle-drivers.ts:265`. Keep the generic-scripted floor out of scope until external fixed-cost/yield calibration lands, as recorded in `lat.md/agent-readiness#Agent readiness audits`.
3. Persist a contract-grain-specific result field (programme id, settled grade, premium cash) in the driver result so the specialty loop can be scored independently of the loss-making generic reference.

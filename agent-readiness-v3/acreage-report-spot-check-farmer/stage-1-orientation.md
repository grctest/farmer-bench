# Stage 1 — Orientation

## Intended behavior

The agent must see planted history, programme eligibility, and report dues before any payment is lost. `lat.md/information-programs.md#Programs` defines enrolment day 30, acreage report day 137, payment day 215, FSA eligibility and stacking; `lat.md/land-water.md#Crop history and rotation` defines the field-history evidence behind reports; `lat.md/tool-catalog.md#Observation and memory` is the observation surface; `lat.md/simulation#Phase clock` fixes the four-phase day.

## What works now (seed 1)

- Opening state is fully readable: `get_programs` returns `{ applications: [], funds: {} }`; `state.programs.baseAcres` is corn 20, soybean 16, winter wheat 4, with APH 180/55/65; the single field `F-001` has 40 acres. These are the numbers an accurate report must respect (`src/farmbench/engine/programs.ts#filedAcreageFor`, `#fsaPlantedAcresForCrop`).
- `get_upcoming_obligations` publishes all three FSA dates with enabling tools: `fsa_election` day 30 to `apply_grant`, `fsa_acreage_report` day 137 to `apply_grant`, `fsa_payment` day 215 to `get_fsa_payment` (`src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines:103-120`). Probe confirmed all three entries at day 1.
- `get_observation` exposes cash, notices, work orders, payable wall, deadlines, and alerts (`src/farmbench/engine/observe.ts#buildObservation`).
- Eligibility is real and now wired: `apply_grant` calls `fsaEligibility` with the actual clock day, base acres, an AGI proxy and conservation flag (`src/farmbench/tools/registry/programs.ts:561-584`; engine gate `src/farmbench/engine/programs.ts#fsaEligibility:154`). At day 31 the probe returns `DEADLINE_PASSED` with `deadlineDay: 30`; the v2 deadline mismatch is gone.

## What is broken or missing now

1. **FSA dates are absent from ambient observation.** `src/farmbench/engine/observe.ts#namedDeadlines:1608-1771` publishes contract, insurance, certification, lease, rent and compliance deadlines but no FSA election/report/payment dates. Probe: `get_observation` at day 1 returned empty `deadlines` filtered for FSA and no FSA alerts. The agent only sees these dates if it explicitly calls `get_upcoming_obligations` (AR-09).
2. **The FSA-payment enabling tool is read-only.** `src/farmbench/tools/registry/finance.ts:120` names `get_fsa_payment`, a calculator, as the enabling tool for the day-215 payment; no tool schedules the ARC/PLC payment, which is posted unconditionally by Night (`src/farmbench/engine/finance/lending-night.ts#settlementSweepsNight:92`). An agent that follows the hint cannot cause or verify the settlement in advance.
3. **No planted-history read dedicated to reporting.** `get_observation` shows fields but not an explicit "planted acres by crop/year" view; the acreage evidence logic exists only in the engine (`src/farmbench/engine/programs.ts#fsaPlantedAcresForCrop:714`) and in the read-only calculator, where it is wrong (AR-01). A no-standing-crop farm cannot learn from the public readout which acre count will pass.

## Exact fixes

- Add FSA election/report/payment deadlines to `namedDeadlines` in `src/farmbench/engine/observe.ts`, using `FSA_ENROLMENT_DEADLINE_DAY`, `FSA_ACREAGE_REPORT_DEADLINE_DAY`, `FSA_PAYMENT_DAY` from `src/farmbench/engine/programs.ts`, with `apply_grant` / `file_acreage_report` as enabling tools. This makes dues visible without an extra tool call.
- Change the day-215 enabling tool in `src/farmbench/tools/registry/finance.ts:120` to a real scheduling/verification action, or state explicitly that the payment is an automatic Night settlement and that `get_fsa_payment` is a preview only.
- Publish a bounded `filed vs planted by crop/year` view in `get_fsa_payment` using the same `fsaPlantedAcresForCrop` helper as `postFsaArcPlc` (see stage 3).

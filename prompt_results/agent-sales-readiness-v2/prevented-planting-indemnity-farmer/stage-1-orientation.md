# Stage 1 - Orientation

Does status expose APH history, coverage ladder, subsidy split and the filing deadline?

- Probe command (intended): `bun run farmbench smoke --seed 1`, `enroll_insurance`, then
  `get_insurance_status`.
- Fixed seed: `--seed 1`.
- Observed ledger delta: **not re-probed** (read-only path; source-only audit).

## Source symbols inspected

- `src/farmbench/tools/registry/observe.ts#get_insurance_status` :1188-1295.
- `src/farmbench/engine/insurance-engine.ts#RMA_INSURANCE_DEADLINES`,
  `#policyDeadlineDay` :263-300.
- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` :177-1685.

## Verdict: advisory-only

Works:

- The status returns every crop policy with coverage level, guarantee per acre, APH,
  subsidy share, premium-rate source, the RMA deadlines object, premium totals, decoded
  non-crop policies with active status and claim counts, and the 7-day adjuster hold.

Broken:

- `aphHistory` is hard-coded to `[]` and `aphSource` is `'rma_profile'` for any calibrated
  crop (`observe.ts:1279-1287`), with the note "APH is the catalog crop profile constant;
  no multi-year production history is modeled." That is false for enrollment: the enroll
  tool does read `harvestYieldsBefore` and derives the APH from 4+ years of harvest
  history (`insurance.ts:364-374`). The status therefore misreports the APH it is meant
  to expose, and an agent cannot see the history behind its guarantee.

Fix: return the actual `harvestYieldsBefore` series and set `aphSource` from whether the
policy APH came from history or the profile; drop the stale note.

Findings: F69-02.

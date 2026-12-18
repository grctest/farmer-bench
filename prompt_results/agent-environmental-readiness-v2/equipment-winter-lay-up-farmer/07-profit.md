# Stage 7 — Profit

Question: does a fixed-seed year reward proper lay-up and punish neglect, or is storage
cosmetic?

## What works

- **source-verified** storage is not cosmetic: shed cover prevents cold-soak condition loss,
  condition drives resale NAV, and the 8,500-cent fee is a real cash expense (see 05 and 06).
  Fire ignition is also exempt for `laidUp` machines (`machinery-system.ts:1691`).
- **source-verified** a laid-up machine is excluded from serviceable capacity
  (`scheduler/capacity.ts:372-379`), so storage has a real opportunity cost in machine slots,
  not just a fee.

## Gaps

- **source-verified** no lens prices the lay-up fee against avoided cold loss. The published
  `equipment-winter-lay-up-farmer` lens (`lifecycle-drivers-environmental.ts:1035-1041`) is a
  `machineLens`: it patches the first machine's condition to 95 vs 25 and resale to 500,000 vs
  150,000 (`:545-559, 772-773`), never invokes `lay_up_machine`, never pays the fee and never
  runs the cold-soak path. The committed baseline records it passing with a +349,952-cent NAV
  delta on seed 3 (`docs/reference/scripted-year-baseline.json`
  `lensCounterfactuals[40]`) — a result guaranteed by the condition patch.
- **source-verified** the separate 365-day `cold_start` driver
  (`lifecycle-drivers-environmental.ts:1943-2094`) is not in `COUNTERFACTUAL_LENS_IDS`
  (`:1935-1936`), is absent from the committed baseline (120 lens rows, no `cold_start`), and
  is called only from a test; its arms also force condition 95/35 and out-of-service state
  rather than differing only in storage.
- **source-verified** because the Night pass is automatic, there is no clean "neglect" arm in a
  normal run: the engine lays machines up for the agent, so a fixed-seed year cannot compare
  "proper lay-up" with "no lay-up" without a state transform that removes `laidUp`.
- **source-verified** the fee and the cold-loss curve are uncalibrated (8,500 cents flat; six
  charged nights; 4–8 points per night), so even a correct lens could not say whether the
  constants are realistic.

## Fix

- Add a paired lay-up lens whose arms differ only in storage: careful = the real
  `lay_up_machine` path (fee posted, cover active), control = the same machines left exposed;
  run it over a multi-day freezing horizon and publish NAV, condition, resale, fee and
  avoided-loss deltas. Regenerate the baseline artifact.
- Publish (or delete) the `cold_start` driver so there is one lay-up evidence path.
- Calibrate `MACHINE_LAY_UP_COST_CENTS` and `MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP` against the
  machine values and repair/resale data before claiming the economics.

## Profit verdict

**Not demonstrated.** Storage has a real cost and a real protective benefit, but no committed
evidence measures the net, and the one named lens cannot fail for an economic reason.

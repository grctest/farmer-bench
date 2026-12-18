# Stage 8 - Evidence and settlement

**Verdict:** NOT-EVIDENCED

**Question:** does a fixed-seed 365-day year produce observable evidence that
every deadline arrives in time, or is the mechanic cosmetic?

## What is proven

The mechanic is **not cosmetic**. Every deadline family in stage 6 is backed by a
settlement path that reads persisted state, not a notice-only record:

- lease rent posts cash or books the shortfall (`obligations-night.ts:393-501`);
- insurance premiums bill and settle (`insurance-night.ts:63-135`, 177-455);
- the lease notice marker is consumed by the renewal engine
  (`lease-engine.ts:1583-1715`);
- property tax pays installments (`property-tax.ts#applyPropertyTax`, 23-160);
- RMA claims are gated by `rmaClaimTimeliness` and `cropClaimReadiness`
  (`calibrated-finance.ts:251-272`, `insurance-engine.ts:1096-1139`);
- the lender review/covenant dates bind real checks (`lender.ts`, day 306 cure
  window per `lat.md/finance.md:49`).

## What is missing

- **No committed probe shows deadlines arriving in time.** The authorized-probe
  seam exists (`src/farmbench/engine/authorized-probe.ts`) but `lat.md/finance.md:91`
  states "no probe has been run". There is no recorded dispatcher call or tick
  hash for a deadline scenario.
- **The fixed-seed reference year records no deadline evidence.** The artifact
  `docs/reference/scripted-year-baseline.json` carries only seed, outcome,
  opening/terminal NAV, profit, `profitable`, harvested lots and `finalHash` per
  attempt. It cannot show whether a lease notice or RMA cutoff appeared, or
  whether a tool was available.
- **No test pins the horizon constants or the tool presence.** A search of
  `tests/` and `src/_astro/tests/` found no assertion on
  `NAMED_DEADLINE_HORIZON_DAYS` or `NEAR_TERM_DEADLINE_DAYS`. The only full-list
  assertion is `tests/unit/tools/leakage.test.ts:151-160`, which pins the Dec 10 row
  at day 2 - i.e. it locks in the out-of-horizon behavior described in stage 4.
  Family-specific tests do assert individual rows (FSA/CRP in
  `tests/programs-authority.test.ts:237-255`, apiary day 200 in
  `tests/unit/w3-apiary.test.ts:336`, lease rent presence in
  `tests/unit/engine/p2-observation-market-paths.test.ts:301`, flower night rows in
  `tests/unit/engine/enh-flower-night-notices.test.ts:47`, planting windows in
  `tests/unit/w4-workorders.test.ts:71-74`), but none asserts the lead time or the
  enabling tool for the premium/certification/lease rows.
- **No evidence the slice is complete under a full-year load.** Because stale
  rows accumulate and the array is uncapped (stage 5), there is no artifact
  showing what the slice looks like on day 200 or 300 of a real run.

## The probe that would close it

Per the prompt's allowed evidence forms, a fixed-seed dispatcher probe should:

1. run `farmbench run --seed 1 --driver scripted_farm_year` (public CLI,
   dispatcher path; `cli.ts:26`, `scripted.ts:461-465`);
2. on days 14, 74, 125, 185, 227, 284 and 344, call `get_observation` through
   `invokeTool` and record `observation.deadlines` plus
   `availableToolsForState`;
3. assert that RMA sales closing appears by day 14, lease notice by day 125,
   premium due by day 167, and Dec 10 by day 284, each with a non-empty
   `enablingTool` (except any row explicitly marked auto-settled);
4. digest the recorded calls and tick hashes with
   `authorized-probe.ts#buildProbeDigest`, and commit the digest to
   `docs/reference/`.

The runner brief for this audit forbids executing tests or season simulations,
so this probe was **not run**; the file/symbol chain above is the evidence
substitute.

## Fix

- Add the probe above (or an equivalent unit test) and a committed digest.
- Add assertions that every deadline row has either an `enablingTool` or an
  `autoSettled` reason, and that no row reports `daysUntil < -7` or a clamped
  `-7` without an overdue marker.
- Extend the reference-year artifact with a bounded deadline snapshot per phase
  so a horizon regression fails `reference:check`.

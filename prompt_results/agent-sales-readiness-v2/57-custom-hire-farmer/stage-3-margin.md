# Stage 3 — Margin

Question: `customWorkMarginCents` — is the margin basis posted to cash, or only
displayed?

## What the source shows (`source-verified`)

- The helper exists at
  `src/farmbench/engine/ancillary-income.ts:128` (`customWorkMarginCents`), built
  from `customWorkRevenueCents` (line 103) and `customWorkCostCents` (line 113).
- **It has no live caller.** A repo-wide search finds it only in
  `src/farmbench/public/engine.ts:495` and `src/farmbench/public/engine-misc.ts:10`
  (barrel re-exports) plus `tests/unit/engine/waste-ancillary-income.test.ts`
  and `tests/unit/helper-readout-wiring.test.ts`. `customWorkCostCents` is
  likewise only re-exported. Live callers of the sibling helpers *do* exist:
  `customWorkRevenueCents` in `custom-job-market.ts:701` and
  `tools/registry/community.ts:1254`; `customWorkLateLiabilityCents` and
  `customWorkStandingHit` in `finance.ts:3217/3228` and
  `custom-job-market.ts:711/719`.
- The live margin in `record_ancillary_income` is computed inline as
  `recordedCents - costCents` (`src/farmbench/tools/registry/finance.ts:3224`),
  where `costCents = fuelCents + laborCents + wearCents + travelCents` and
  **all four are caller-supplied** (`:3198-3203`, each `Math.max(0, ...)`).
  The tallied margin (`netCents`) is the cash leg of one balanced posting:
  `cash` debit `netCents`, `fuel`/`labor`/`repairs`/`contractor_expense` debits
  for the caller's costs, `custom_work` credit `recordedCents`
  (`finance.ts:3264-3315`).
- Probe (`RECORD_WITH_EVIDENCE_AND_FAKE_PRICE`): gross offer 6000×3=18 000 was
  capped to `recordedCents: 9000`; caller costs `fuelCents:1000, laborCents:500`
  were debited; `netCents: 7500` landed on cash; `custom_work` credited 9000.
  With no cost arguments, the whole `recordedCents` (4500 in the evening probe)
  lands on cash as margin.

## What is broken or missing for an agent

1. **The documented margin helper is dead code.** `lat.md/enterprise-economics.md`
   (Ancillary income) says `customWorkMarginCents` and `customWorkLateLiabilityCents`
   "price custom work and lateness". The late helper is live; the margin helper
   is not. Per the audit rule ("a published function with no caller is a
   defect"), this is F57-02.
2. **Margin is not engine-derived.** Every cost leg is a caller argument that
   defaults to `0`. An agent can settle a job with zero fuel/labour/wear/travel
   and take the entire capped revenue as cash margin; there is no state read of
   fuel burned, operator hours or machine wear at settlement. Contrast
   `accept_custom_job`, which prices a real contractor crew leg
   (`crewCostCents`, `contractor_expense`, probe `ACCEPT_CUSTOM_JOB_TILLAGE`:
   revenue 9000, crew cost 7770, cash delta +1230).
3. **No margin field is persisted or surfaced.** `netCents` is returned in the
   call `data` and posted to the ledger, but nothing records margin that an
   observation or a NAV read can see, and the ledger has no separate margin
   account.

## How to fix

- Either wire `customWorkMarginCents` into `record_ancillary_income` (pass the
  published offer's rate/units and a **state-derived** cost basis) or remove it
  from the public barrel and stop presenting it as a live pricing helper in
  `lat.md/enterprise-economics.md`.
- Derive cost from state: fuel from `machine` burn/hour × `lastProgressHours`,
  labour from the owner-hour opportunity cost or crew rate, wear from
  `applyMachineWear`-style condition loss, travel from haul distance — or,
  minimally, reject non-zero caller costs with `VALIDATION_ERROR` and post a
  published fixed cost-per-unit.
- Return and persist `marginCents` alongside `netCents` so stage-3 value flow
  is observable.

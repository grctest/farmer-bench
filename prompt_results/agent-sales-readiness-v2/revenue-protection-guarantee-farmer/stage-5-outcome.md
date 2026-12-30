# Stage 5 — Outcome

## Question

Does the day-365 Night pass post one state-derived cash indemnity while a missed deadline, over-reported acres or duplicate notice pays nothing?

## What works

The outcome plumbing is live:

- `src/farmbench/engine/finance-system.ts#createFinanceSystem` calls `insuranceSettlementNight` inside the Night finance composer.
- `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` is day-365 gated, calls `cropClaimReadiness`, checks the shared disaster recovery cap and posts `settledCents`.
- On success it writes a balanced ledger posting: debit `cash`, credit `other_income`, memo `Insurance indemnity: <policyId>`. This matches the single-ledger authority in `lat.md/finance.md#Ledger`.
- A missing claim, late notice, missing documents or uncleared 7-day hold leaves `settledCents: 0` and emits `INSURANCE_CLAIM_BLOCKED`.
- Over-reported insured acres trigger `INSURANCE_FRAUD` with a 25% premium fine bounded by cash and accounts payable.
- A second report in the same policy-year returns `ALREADY_FILED`; the settlement loop also has a `settledCropYears` guard against duplicate policies.

## Critical gap — the settlement prices the wrong year

`runTick` advances `state.clock` before running systems, while `insuranceSettlementNight` receives the completed day-365 clock as `ctx.clock` (`lat.md/simulation.md#Tick ordering`). The settlement then calls `indemnityCentsFromPolicy(next, policy)` without passing a year. That helper reads `state.clock.yearIndex`, which is already the next crop year, so it looks for harvests and field stands in the new year. It finds none, computes `actualBuPerAcre = 0`, and pays the full `APH × coverage × harvest price × insuredAcres` guarantee.

The seed-1 probe confirmed this on the real day-365 Night transition:

- 40 bu/ac harvested against a 164 bu/ac guarantee: direct pre-tick calculation **2,356,000c**, live tick settlement **3,116,000c** (full guarantee).
- 200 bu/ac harvested, no shortfall: direct pre-tick calculation **0c**, live tick settlement **3,116,000c** (full guarantee).
- `clockAfterTick` was year 1, day 1, morning, while the policy year was 0.

This is finding F-01 and it invalidates the "state-derived" claim on the normal live path.

## Other gaps

1. **Terminated failed stand becomes "no acres planted".** `insuranceSettlementNight` derives `plantedAcres` by summing `state.harvestLog` acres plus fields whose current `cropStand` still exists. `terminate_crop` clears `field.cropStand` (`src/farmbench/engine/crop-completion.ts`). A failed stand that is terminated before harvest has no harvest log, so settlement emits `INSURANCE_FRAUD` and pays zero (F-02).
2. **Partial-field policies settle against farm-wide production.** `policy.fields` is persisted at enrollment, but `indemnityCentsFromPolicy` and `insuranceSettlementNight` ignore it and aggregate every crop harvest/stand (F-04).

## Fix

In `src/farmbench/engine/finance/insurance-night.ts#insuranceSettlementNight` and `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`:

- pass the completed `clock.yearIndex` into the yield read and use that year for both `harvestLog` and field-stand evidence;
- derive planted acres from persisted planting evidence (completed planting work orders or a planting ledger), not surviving crop state, treating failed/terminated stands as planted;
- keep harvested bushels/acres separate from planted acres and filter both by `policy.fields` once harvest records carry a `fieldId`.

Add regression tests that execute the settlement through `runTick`/`endPhase`, terminate a failed stand before day 365, and settle an insured subset of fields.

## Live caller chain

`createFinanceSystem` → `insuranceSettlementNight` → `indemnityCentsFromPolicy` → `indemnityCents` → `reportCropLossNotice` / `cropClaimReadiness` / `applyEffects` ledger posting.

## Status

- Evidence class: `source-verified` and fixed-seed runtime-probed; see [verification.md](verification.md).
- Outcome: **Broken on the normal day-365 path (F-01); failed-stand and partial-field edge paths are also incorrect (F-02, F-04).**


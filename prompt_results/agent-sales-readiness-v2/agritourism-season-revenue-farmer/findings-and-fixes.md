# Findings and fixes — agritourism season revenue farmer

## F-01 — `ownerHourConflict` is not on the agritourism path (Low, advisory-only on this lens)

- Evidence: `engine/ancillary-income.ts:88-95` defines the helper; its only callers are `tools/registry/finance.ts:2099` (ancillary income) and `engine/custom-job-market.ts:381`. `hostAgritourism` enforces `bookedOwnerHours + ownerHours <= 8` directly at `engine/diversified-enterprises.ts:459-470`.
- Impact: two different owner-hour rules coexist; an agent citing the prompt helper cannot predict the agritourism gate.
- Fix: have `hostAgritourism` call `ownerHourConflict(bookedOwnerHours + ownerHours, MAX_AGRITOURISM_OWNER_HOURS_PER_DAY)` instead of the inline inequality, keeping the same `CAPACITY_EXCEEDED` code.

## F-02 — Policy requirement is not disclosed by the status read (Low, advisory-only)

- Evidence: `tools/registry/diversification.ts:612` exposes `AGRITOURISM_OFFERINGS` but no non-crop coverage field; the requirement appears only as `INSURANCE_REQUIRED` with `enablingTool: 'enroll_non_crop_policy'` on a failed attempt (`diversified-enterprises.ts:443-450`).
- Impact: an agent must burn a failed action to discover the >20-head requirement.
- Fix: include `nonCropPolicyRequiredAboveHeads: 20` and the current decoded policy status from `programs.ts#nonCropCoverageForAgritourism` in `get_enterprise_status`, using the same helper the gate reads.

## F-03 — Standing source is hard-coded to the first neighbour (Medium, silent default risk)

- Evidence: `engine/diversified-enterprises.ts:488` reads `state.neighbours?.[0]?.standing ?? 100` with no buyer/contact selection; `lat.md/community-welfare#Community standing` describes a broader standing model.
- Impact: realized gross depends on neighbour ordering rather than a named counterparty; an agent cannot improve standing with a specific buyer.
- Fix: resolve a named community/counterparty standing via an existing authority (e.g. `engine/community.ts` standing lookup) with the first-neighbour value retained only as a documented fallback.

## F-04 — No fixed-seed runtime proof captured (Medium, evidence gap)

- Evidence: `bun src/farmbench/cli.ts run --seed 1` attempted five times; all aborted with injected `EIO` on CLI command modules before dispatch. `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`) contains no agritourism lens.
- Impact: no committed artifact shows cash/NAV/standing from an agritourism event or verifies the repeat-day guard.
- Fix: add a non-proxy counterfactual that dispatches `offer_agritourism` on seed 1 with arms `in season + policy` vs `out of season`, asserting cash delta, the `other_income`/`custom_work` ledger pair and standing change. Rerun the CLI probe on a fault-free host.

## Verified working (not findings)

- Four real offerings with published prices, seasons and headcaps (`diversified-enterprises.ts:30-71`).
- Season, headcount, daily head/hour caps, event cap, cash affordability and persisted non-crop policy gates (`:428-487`; `programs.ts:838-858`).
- Engine-derived standing-scaled gross with no caller rate (`:488-492`; `diversification.ts:102-128`).
- Two balanced ledger postings and separate standing update (`:499-530`).

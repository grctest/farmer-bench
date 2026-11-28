# Findings and fixes — agritourism season revenue farmer

Severity-ranked; each finding is **source-verified**, **runtime-probed**, or **committed-artifact**.

## F-01 — `ownerHourConflict` is not on the agritourism path (Low, advisory-only on this lens) — source-verified

`engine/ancillary-income.ts#ownerHourConflict` (`:88-95`); its only callers are `tools/registry/finance.ts:2099` (ancillary income) and `engine/custom-job-market.ts:381`. `hostAgritourism` enforces `bookedOwnerHours + ownerHours <= MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` directly at `engine/diversified-enterprises.ts:459-471`. Two different owner-hour rules coexist.
**Fix:** have `hostAgritourism` call `ownerHourConflict(bookedOwnerHours + ownerHours, MAX_AGRITOURISM_OWNER_HOURS_PER_DAY)`, keeping the `CAPACITY_EXCEEDED` code.

## F-02 — Policy requirement is not disclosed by the status read (Low, advisory-only) — source-verified

`tools/registry/diversification.ts:612` exposes `AGRITOURISM_OFFERINGS` but no non-crop coverage field; the requirement appears only as `INSURANCE_REQUIRED` with `enablingTool: 'enroll_non_crop_policy'` on a failed attempt (`engine/diversified-enterprises.ts:443-450`). An agent must burn a failed action to learn the >20-head rule.
**Fix:** include `nonCropPolicyRequiredAboveHeads: 20` and the current decoded policy status from `programs.ts#nonCropCoverageForAgritourism` in `get_enterprise_status`, using the same helper the gate reads.

## F-03 — Standing source hard-coded to first neighbour (Medium, silent default risk) — source-verified

`engine/diversified-enterprises.ts:488` reads `state.neighbours?.[0]?.standing ?? 100` with no buyer/contact selection, and `:525-529` adjusts that same neighbour's standing. `lat.md/community-welfare#Community standing` describes a broader model. Realized gross depends on neighbour ordering, so an agent cannot improve standing with a named counterparty.
**Fix:** resolve a named community/counterparty standing via an existing authority (e.g. `engine/community.ts` standing lookup), retaining the first-neighbour value only as a documented fallback.

## F-04 — No fixed-seed season proof captured (Medium, evidence gap) — committed-artifact / runtime-probed

`bun src/farmbench/cli.ts run --seed 1` could not run (Bun absent; Node aborts on `bun:` imports). `COUNTERFACTUAL_LENSES` (`runner/lifecycle-drivers-environmental.ts:1524-1535`, 120 lenses) and `docs/reference/scripted-year-baseline.json` contain no agritourism lens or entry. No committed artifact shows cash/NAV/standing from an offering or verifies the repeat-day guard.
**Fix:** add a non-proxy counterfactual dispatching `offer_agritourism` on seed 1 with in-season+policy vs out-of-season arms; assert cash delta, the `other_income`/`custom_work` ledger pair and a standing change. Rerun the CLI probe on a fault-free host.

## Now fixed since the original audit (verified, not findings)

- Four real offerings with published prices, seasons and headcaps exist (`engine/diversified-enterprises.ts#AGRITOURISM_OFFERINGS`, `:30-71`).
- Season, headcount, daily head/hour caps, event cap, cash affordability and persisted non-crop policy gates are enforced (`:430-487`; `programs.ts#nonCropCoverageForAgritourism`).
- Gross is engine-derived and standing-scaled with no caller rate (`:488-492`; `tools/registry/diversification.ts:102-128`).
- Two balanced ledger postings (revenue `cash`/`other_income` at `:499-511`, labour `custom_work`/`cash` at `:512-524`) plus a separate standing update (`:525-530`).
- The action is exposed as `offer_agritourism` (`tools/registry/diversification.ts:96`).

## Verified working (not findings)

- Owner-hour and headcount conflicts return `CAPACITY_EXCEEDED` with observed values in `data` (`:468-484`).
- `claimNoticeMet`-style caller attestations are not used here; the policy is decoded from persisted state.

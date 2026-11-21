# Stage 7 — Profit

Intended behavior: a fixed-seed 365-day lease-only year must be able to clear rent and leave cash and NAV positive. `lat.md/scoring#NAV and outcomes` defines dual-basis NAV and outcome ranking; root `README.md:3-7` is candid that the shipped scripted driver is not reliably profitable; `lat.md/enterprise-economics#calibrated cash-rent tiers and benchmarks` points at Story County rent tiers and FINBIN benchmarks as the calibration basis.

## What works now (verified, seed 1)

- Tenant NAV is now honest: unpaid contracted rent is folded into `outstandingObligationsCents` via `remainingContractedLeaseRentCents` (`src/farmbench/engine/scoring.ts:580-617`). The regenerated baseline opening NAV is 26,586,000¢ (previously 27,486,000¢), exactly 900,000¢ lower — the annual rent that was previously omitted. This closes v1/v2 F6.
- The grain-sale path is fixed: the scripted driver now dries and delivers its crop, so `harvestedCropLots:1` is recorded for each seed and crop revenue books (`docs/reference/scripted-year-baseline.json`; root `README.md:7`).
- A real `tenant_farmer` driver id is registered (`src/farmbench/runner/lifecycle-drivers.ts:144-148`, `:671-679`), though it is only a read-only coverage probe that calls `get_financial_report` daily — a useful regression/scaffold, not a strategy.
- No tenant-specific action is a no-op or notice-only: leasing, planting, rent settlement, notice/termination, renegotiation and acreage filing all mutate state and post ledger entries as verified in Stages 2–6.

## Broken / missing now

- **F13 still open:** the regenerated baseline is **0/3 profitable**. Seed 1: opening 26,586,000¢ → terminal 20,951,406¢, profit −5,634,594¢; seed 2 −5,100,325¢; seed 3 −4,928,778¢ (`docs/reference/scripted-year-baseline.json`). `scripts/check-reference-year.ts` verifies recorded vs fresh NAVs, profit cents and harvested-lot counts but has **no `profitCents > 0` floor**. Root `README.md:3` still states the benchmark is not a proven proven-playable scored benchmark.
- The loss is driven by external economic calibration — fixed household draw and rent against one 40-acre field and uncalibrated yields — which the post-v2 passes deliberately left for external data rather than arbitrary constants.
- **F14 still open (doc drift):** `lat.md/validity-evidence.md:11` contains both "the shipped script is profitable on one of the three seeds" and "the regenerated reference is therefore unprofitable on all three seeds" in the same paragraph; the artifact is 0/3. `lat.md/land-water#Leases` also presents helper names loosely relative to the now-wired code.
- The `tenant_farmer` driver does not actually lease/farm, so there is no provider-free demonstration that a tenant strategy can clear rent.

## Exact fixes

- F13: calibrate per-acre gross/yield and fixed household/rent costs from external data so a 40-acre leased corn year can clear rent; then add a `profitCents > 0` gate to `scripts/check-reference-year.ts` and regenerate `docs/reference/scripted-year-baseline.json`. Do not invent constants locally — this is explicitly an external-data item.
- F13: extend the `tenant_farmer` case in `lifecycle-drivers.ts:671-679` into a real provider-free loop (`create_lease` → `plant_field` → `settle_crop_share` → `give_lease_notice`/`terminate_lease` → rent settlement) so the lease-only strategy is exercised end to end, and use it as the profitability probe.
- F14: remove the stale "profitable on one of the three seeds" clause from `lat.md/validity-evidence.md:11`, keep the baseline scoped as reproducibility evidence, and align `lat.md/land-water#Leases` with the now-wired formulas and real tool names; run `lat check`.
- Keep the F6 regression: scoring a tenant run with vs without a new fixed lease must drop NAV by the present value of remaining installments, with `assertNavBreakdownReconciles` green.

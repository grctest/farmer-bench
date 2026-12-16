# Stage 6 — Related controls

Question: trace `claimPayoutCents` and `settleEnergyContracts` via their live callers as at-most-once comparators.

## What works

- `src/farmbench/engine/non-crop-insurance.ts#claimPayoutCents` prices a non-crop claim from persisted policy terms and is guarded by the already-settled check in the tool/engine (`claimNoticeMet`, coverage fields); the policy settlement path uses `settledCents` bounded by the invariant (`lat.md/invariants.md#Invariant hub`).
- `src/farmbench/engine/diversified-enterprises.ts#settleEnergyContracts` meters each site once per site-year behind a ledger once key (`energy-settlement:`), and `settlePowerExport` once per meter credit sequence (`power-export-settlement:`), per `lat.md/enterprise-economics.md#Energy lifecycle`.

## What is broken or missing

- These are comparators only; the ecosystem seam has its own marker plus once-key, which is at least as strong.

## Evidence

- Source-verified: `non-crop-insurance.ts`; `diversified-enterprises.ts` once-key discipline.

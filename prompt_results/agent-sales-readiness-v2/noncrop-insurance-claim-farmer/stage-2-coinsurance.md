# Stage 2 — Coinsurance

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/enterprise-economics.md#Upkeep, insurance, and lending`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with a bin carried at 50% of the 80% requirement; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source applies `coinsurancePenaltyFactor` (`engine/non-crop-insurance.ts:67-80`) → 62.5% recovery for half coverage; `claimPayoutCents` is called at `tools/registry/insurance.ts:1106`.
- Source symbols inspected: `engine/non-crop-insurance.ts:60,67-80,118-141`; `tools/registry/insurance.ts:1106-1113`.

The documented haircut is live on the claim path; the remaining issue is the unbounded loss evidence branch (F-01), not coinsurance.

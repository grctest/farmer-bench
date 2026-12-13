# Stage 7 - Liability

Question: does decommission actually debit cash at end of life, or stay an advisory note?

## What works

- The liability is booked at conversion: 10% of capital to `losses` / `accounts_payable` behind a `decommission-book:` once key (`src/farmbench/engine/diversified-enterprises.ts:726-745`), and NAV reads it through pooled obligations (`lat.md/enterprise-economics.md#Energy lifecycle`; `src/farmbench/engine/scoring.ts#computeNav`).
- `retireDiversifiedEnterprise` (`diversified-enterprises.ts:1369-1500`) discharges it for cash: it computes disposal proceeds, refuses with `INSUFFICIENT_FUNDS` when cash + proceeds < payable, posts disposal proceeds to cash/other_income, then debits `accounts_payable` and credits `cash` per asset behind a `decommission-discharge:` once key, and removes the site, structure and field seam.
- It is reachable through `retire_enterprise` (`src/farmbench/tools/registry/diversification.ts:642-720`).

## What is broken or missing

- **Retirement is all-or-nothing per enterprise.** `assets = target === 'energy' ? current.energySites : current.digesters` retires every site of the target, and the tool exposes no asset id. An agent cannot divest one underperforming site while keeping the rest. See FB-53-02.
- The decommission payable is shared/pooled, so an asset's discharge is capped by the remaining `accounts_payable` balance; correct, but the per-asset attribution depends on the pooled balance.

## Fix

See FB-53-02: accept an optional `assetId` and retire only that site (or document the enterprise-level design).

# Stage 6 — Monetization, exit and NAV

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tool: `retire_enterprise` (plus NAV reads).

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Retire targets | `src/farmbench/tools/registry/diversification.ts#diversificationToolEntries` (order 137, lines 642-772+) | source-verified | `livestock`, `apiary`, `energy`, `digester`. |
| Energy retire | same (699-771) | source-verified | Clears `energySites`, removes structures/field energyUse. |
| Decommission payment | same (706-740) | source-verified | `payableCents = min(liability, accounts_payable)`; `cashPaid = min(payable, cash)`. |
| Residual payable | `src/farmbench/engine/diversified-enterprises.ts#diversifiedDecommissionLiabilityCents` (402-416) + retire | source-verified | After retire, liability sum is 0 because `energySites` is empty, while unpaid payable may remain. |
| Disposal proceeds | `src/farmbench/engine/diversified-enterprises.ts#diversifiedDisposalProceedsCents` (419-431) | source-verified | Depreciated resale. |
| Invariants | `src/farmbench/engine/state/invariants-extra.ts#assertDiversifiedState` (lines 249-267) | source-verified | Bounded sites and record validity. |
| NAV | `src/farmbench/engine/land-enterprises.ts#landEnterpriseNavBucket`; `scoring.ts#computeDetailedNav` | source-verified | Assets/liabilities enter NAV once. |

## Trace

- Exposed: one entry; target aliases `enterpriseId/target/enterprise/id`.
- Reachable: target must have live records else `NOT_FOUND`.
- Executed: mutates structures, fields, diversified state, ledger, cash.
- Effective: energy sites removed and field cropping eligibility restored.
- Observable: returns `releasedDecommissionLiabilityCents`, `decommissionCashPaidCents`,
  `unpaidDecommissionCents`.
- **Gap (Medium, F18-A):** when `cash < payable`, the payable balance remains on
  `accounts_payable` but the site record is gone, so `get_power_status` /
  `diversifiedDecommissionLiabilityCents` no longer attribute it (NAV still carries
  the payable through `outstandingObligationsCents`, `scoring.ts:1279`).
  `unpaidDecommissionCents` is reported as `payableCents - cashPaidCents`, which
  understates the true residual `liabilityCents - cashPaidCents` when the payable
  account was already drawn down.
- **Gap (Medium, NEW-01):** the energy branch removes the installation structures
  without crediting their resale value, while the digester branch posts
  `diversifiedDisposalProceedsCents` for the same kind of structure.

## Verdict

**Partially functional (source-supported).** Divestiture removes assets correctly, but residual decommission payable loses its attribution (F18-A, Medium). Runtime not re-probed.

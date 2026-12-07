# Stage 6 — Value effects

Goal: compare `fullConditionValueCents`, `withRecomputedResale`, `repairQuoteCents`,
`dealerRepairQuoteCents` and `machineSaleQuoteCents`; verify stable basis, condition
applied once, shop-versus-dealer economics, and that NAV cannot compound from repeated
low-condition repairs.

## Evidence matrix

| Gate | Result | Evidence |
| --- | --- | --- |
| Exposed | Pass | sale/acquisition/auction entries in machinery registries |
| Reachable | Pass | machines owned at opening |
| Executed | Pass (source) | quotes are pure functions of the stable basis |
| Effective | Pass (source) | repair quotes use `fullConditionValueCents`, not current resale (`engine/shop.ts:325-328`) |
| Observable | Pass | quotes returned by tools and alerts |
| Settled/durable | Pass (source) | resale recomputed on every condition write (`machinery.ts:541-554`) |
| Repeatable | Pass | no compounding: basis is stable across repairs |

## Trace

- **Stable basis:** `fullConditionValueCents(machine)`; `withRecomputedResale` restores
  the basis and recomputes `resaleValueCents` from condition once (`machinery.ts:541-554`).
- **Repair quote:** `repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)`
  (`engine/shop.ts:325-328`).
- **Dealer quote:** `dealerRepairQuoteCents` is catalog/source-derived with no reputation
  mutation (`lat.md/machinery-labor.md#Acquisition and auctions`).
- **Sale quote:** `machineSaleQuoteCents` shares the resale basis, so NAV cannot exceed
  what the machine fetches.
- **Leased guard:** `realisticResaleValueCents` returns 0 for leased machines, preventing
  a leased-asset NAV mint (`machinery.ts:565-570`).
- **Source symbols:** `fullConditionValueCents`, `withRecomputedResale`,
  `repairQuoteCents`, `dealerRepairQuoteCents`, `machineSaleQuoteCents`.
- **Evidence class:** source-verified.

The condition-applied-once invariant holds. The remaining value-side issue is indirect:
a free bay-hours upgrade (MSH-01) lets more repair jobs run at no capacity cost.

Verdict: **fully functional (source)** for value basis. Runtime: not re-probed.

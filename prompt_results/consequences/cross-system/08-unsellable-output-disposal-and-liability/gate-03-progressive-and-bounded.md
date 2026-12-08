# Gate 03 — Progressive and bounded

Decay, carcass deadline, duty/notice fines and uncovered obligations worsen under published
clamps with integer cents and bounded retention.

- Night waste liability accrues in whole safe-integer cents, floored at zero and capped per
  tick by `WASTE_NIGHT_LIABILITY_CAP_CENTS` (`waste-system.ts:236,278-309`).
- Each accrual is stamped once per spill and crop year (`wasteLiabilityStamp`,
  `waste-system.ts:262-267`).
- Waste duty costs come from one published table (`wasteDutyCostCents`, `:157-163`).
- Spill penalty scales with spill size in whole cents (`spillPenaltyCents`, `:193-204`).
- Uncovered obligations post through the balanced ledger (`postUncoveredObligation`,
  `finance/obligations-night.ts:289`).

Verdict: **partial** (source-verified bounds and integer settlement, but the per-tick cap is
applied once per spill-year with no posted-total memory; see NEW-01).

# Stage 6 — Reputation and standing (collateral/lien)

Verdict: **Fully functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Lender standing key | `src/farmbench/engine/reputation.ts#LENDER_REPUTATION_KEY` | Pass |
| Terms multiplier | `#lenderStandingTermFactor` from `#reputationTermsMultiplier`, applied to line/term pricing | Pass |
| Default remembered | `#recordLoanDefaultConsequences` on covenant default; persistent score/defaults fields | Pass |
| Caller cannot set standing | No tool argument; standing is read-only in status | Pass |

Trace: `checkLenderCovenants` → `recordLoanDefaultConsequences` → `recordDefaultReputation`. No finding (the marker-lifetime defect is LIEN-B, a covenant-accounting issue).

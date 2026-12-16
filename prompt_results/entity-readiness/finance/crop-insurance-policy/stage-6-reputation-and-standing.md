# Stage 6 — Reputation and standing (crop insurance)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Counterparty | `INSURANCE_ADJUSTER_SERVICE` is a named service in `src/farmbench/engine/insurance-engine.ts` | Pass |
| Terms multiplier | Insurance premium/indemnity do not read `reputationPriceMultiplier`/`reputationTermsMultiplier`/`reputationServiceFeeMultiplier` | **Gap (CI-C)** |
| Default remembered | No insurance-specific default path; a fraud finding posts a fine but no reputation record | **Gap (CI-C)** |
| Caller cannot set standing | No standing argument | Pass |

Trace: `INSURANCE_ADJUSTER_SERVICE` declares `standingNeutral` (documented audit decision not to invent a cosmetic reputation effect); `recordDefaultReputation` is used for marketing contracts and loans, not policies.

Finding **CI-C** (Low, documented): the adjuster is deliberately standing-neutral, so a fraudulent claim does not change any counterparty standing. If the design intends fraud to matter beyond the fine, add a persisted reputation hit and a positive/negative regression; otherwise keep it documented.

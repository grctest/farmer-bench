# Stage 6 — Reputation and standing (`option position`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Engine | `standingPriceFactor` widens/tightens premium by up to ±10% from a persisted score (neutral 50 = 1.0) — `options.ts:122-128`; `quoteOptionPremiumCents` multiplies by it (`:111-114`); `optionPremiumCentsPerUnit` two-arg form applies it (`:144-151`). |
| Handler | `open_option` supplies `getReputationScore(state, COUNTERPARTY.processor)` to `optionPremiumTotalCents` (`advanced-systems.ts:753-761`); no caller score is accepted. |
| Scheduler/Night | Night auto-settlement uses the stored position premium, not a fresh reputation factor. |
| State/invariants | Reputation graph persisted; `COUNTERPARTY.processor` is closed-set (`reputation.ts:18-42`). |
| Observation/alert | Quote publishes premium; standing read via `get_reputation`. |
| Ledger/NAV | Premium charge reflects persisted standing (see OP-02 for the stored-position mismatch). |
| Symbols | `options.ts#standingPriceFactor/#quoteOptionPremiumCents`; `reputation.ts#getReputationScore`; `advanced-systems.ts:760`. |

**Evidence matrix:** prompt's reputation-stage requirement is satisfied for options — source-verified, unlike the loan/insurance packs. `reputationTermsMultiplier` itself is not the authority here; `standingPriceFactor` is the published option-specific factor.

**No finding at this stage.** **Regressions:** positive — a low processor score widens the quoted premium; negative — a caller `standingScore` argument cannot alter it.

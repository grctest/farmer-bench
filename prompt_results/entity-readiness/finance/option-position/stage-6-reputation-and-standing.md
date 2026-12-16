# Stage 6 — Reputation and standing (option)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Price multiplier | `src/farmbench/engine/options.ts#standingPriceFactor`: neutral 50 = 1.0, ±10% at extremes, applied to the premium | Pass |
| Caller cannot set score | `open_option` derives the score itself; no score argument is read | Pass |
| Correct counterparty | `open_option` reads `getReputationScore(state, COUNTERPARTY.processor)` | **Gap (OPT-A)** |
| Default remembered | No option-specific default path; margin calls are auto-posted | Partial |

Trace: `standingPriceFactor`; `src/farmbench/tools/registry/advanced-systems.ts#open_option` (`standingScore`).

Finding **OPT-A** (Medium): option premium is priced from the *processor* counterparty's standing, not an options exchange/broker. A livestock processor default therefore changes option premiums, and options activity never builds the standing it consumes. Fix: add an `optionsBroker` counterparty key and seed it; positive regression: broker standing 85 lowers the premium; negative: a processor default leaves it unchanged.

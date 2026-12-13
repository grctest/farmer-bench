# Stage 1 - Orientation

**Verdict: Exposed and Effective in source; runtime not re-probed.**

`get_lender_status`, `get_credit_status` and `get_upcoming_obligations` are registered read-only tools. Lender status publishes live NAV, covenant inputs and results, borrowing base, package gaps, rating, pending disbursements and a what-if mode that computes hypotheticals without mutating state.

## Trace

| Gate | Tool/action | Handler / engine | Evidence |
| --- | --- | --- | --- |
| Exposed | `get_lender_status` | `src/farmbench/tools/registry/finance.ts:1379`, phase `*` | source-verified |
| Exposed | `get_credit_status` | `finance.ts:1141` | source-verified |
| Exposed | `get_upcoming_obligations` | `finance.ts:1010` | source-verified |
| Reachable | no prerequisite | read-only handlers | source-verified |
| Executed | state-derived inputs | `covenantInputsFromState` (`lender.ts:1025-1062`), `borrowingBaseFromState` (`:309-311`) | source-verified |
| Effective | NAV from live state | `computeNav(state).total` (`finance.ts:1402-1407`) | source-verified |
| Effective | package gaps | `lenderPackageStatus(lenderFiledDocuments(...))` (`finance.ts:1440-1448`) | source-verified |
| Effective | what-if isolation | overrides only reassign local variables (`finance.ts:1457-1530`); no state write | source-verified |
| Effective | guarantee what-if is a quote | `lenderReadoutExtras` → `guaranteePricingCents` (`lender.ts:1390-1413`) | source-verified |
| Observable | rating, band, rollover decision | readout fields below `:1530` | source-verified |
| Settled | n/a | no mutation | source-verified |
| Repeatable | pure read | same state, same output | source-verified |
| Runtime | a season | not executed | not re-probed |

## Evidence matrix

| Claim | Symbol | Class |
| --- | --- | --- |
| Covenant inputs are documented proxies from state | `covenantInputsFromState` (`lender.ts:1025-1062`) | source-verified |
| Working capital is assets minus liabilities, not cash-only | `:1032-1052` | source-verified |
| Insurance covenant reads an active crop policy | `cropPolicyActiveFor` (`:1056-1058`) | source-verified |
| What-if never writes state | handler returns `{ state, ... }` with the original state (`finance.ts:1379-1560`) | source-verified |

## Gaps

- The what-if path accepts caller `rating`, `filedDocuments` and `openBreaches` for display only; no caller value reaches the persisted check. Not a defect.

Setup: seed 42 recorded, `realism_v1`, default opening scenario, 365-day horizon. Runtime not re-probed.

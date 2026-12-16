# Stage 5 — Default (co-op capital call)

Verdict: **Partially functional**. Evidence class: **source-verified**.

| Gate | Evidence | Result |
|---|---|---|
| Once-only default | `coop_call_default:<year>:<id>` marker; replay only removes the item | Pass |
| Equity write-down | `min(ledger coop_equity, 5% × equityCents)` posted as `losses` debit / `coop_equity` credit, and `coop.equityCents` reduced | Pass |
| Debt key | `coop_call_default_cents:<year>` accumulates the unpaid call | Pass |
| Standing hit | Reputation/coop standing docked in the default branch | Pass |
| Debt is a real liability | The funds key is not a ledger liability and not counted in NAV | **Gap (COOP-A)** |
| Paying the debt is bounded | The payment tool restores the full `debtCents` to `coop.equityCents` by debiting `coop_equity`, even though only the 5% write-down was impaired | **Gap (COOP-C)** |

Findings **COOP-A** (High): a defaulted call creates an unbooked obligation; NAV ignores it, so the farm can look solvent while owing the co-op. **COOP-C** (Medium): paying the debt increases co-op equity by the full debt while cash leaves, so NAV is unchanged and the equity increment can exceed the 5% write-down; whether that is a capital contribution or a settlement of an impaired claim needs a design decision. Fix: persist the written-down cents per call and either cap the restoration or document that the payment buys equity at face. Positive regression: default lowers NAV by the unpaid call, payment lowers cash and clears it. Negative regression: paying cannot raise equity above its pre-default value.

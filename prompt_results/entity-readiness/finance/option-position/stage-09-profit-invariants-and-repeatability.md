# Stage 9 — Profit, invariants and repeatability (`option position`)

**Stage verdict: Not verifiable for economics; technical support partially functional.**

| Gate | Evidence |
|---|---|
| Cash flows (source) | Long premium debit at open (`advanced-systems.ts:773-792`), short premium credit + margin debit (`:793-829`), exercise/expiry settlement (`:905-964`), Night auto-settlement/margin calls (`financial-lifecycle.ts:77-206`). |
| Invariants | `assertAdvancedSystemsState` bounds positions; ledger requires positive integer amounts and balance (`ledger.ts:141-168`). |
| Year-2 continuity | Position status, premium, expiry stamps and margin records are persisted with no year reset found — source-plausible, not probed. |
| Harness faults | None observed; no run executed. |
| Economic evidence | `README.md:3-5` limits scripted-year artifact to reproducibility evidence; no option-specific driver or published net premium/exercise figure. |

**Evidence matrix:** state-derived cash stack — source-verified; continuity — source-derived, not probed; entity profit — **not verifiable**; guard codes — source-verified only.

**Finding OP-05 (Medium):** add a seed-1 option driver/lens publishing recomputed premium-minus-payout cash and two-year position/standing continuity. **Regressions:** positive — recomputed cash matches ledger; negative — forged mark cannot alter it.

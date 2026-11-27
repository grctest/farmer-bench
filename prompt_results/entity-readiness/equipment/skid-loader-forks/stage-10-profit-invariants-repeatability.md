# Stage 10 — Profit, invariants and repeatability (`skid_loader_forks`)

**Stage verdict: Not verifiable for economics; technical support partially functional.**

| Gate | Evidence |
|---|---|
| Cash stack (source) | Catalog buy/lease (`registry/machinery.ts:923-925,1736-1765`); switch time only at configure; 5 L/h from forks' stamped 70 L tank (`machinery-system.ts:100-106`); service fee, repair quote, resale less 3% + 15,000¢. |
| Construction value (source) | One construct completion restores 10 condition points to a structure (`infrastructure-assets.ts:89,940-1008`), scored through structure bucket; no fork-specific material-handling rate exists (FRK-05). |
| Invariants | Tick/persisted-read hub (`invariants.ts:1084,1271-1279`); balanced ledger (`ledger.ts:141-168`). |
| Year-2 continuity | Hours/condition/fuel/lay-up/construct stamps persisted with no year reset found — source-plausible, not probed. |
| Harness faults | None observed (no run executed). |
| Economic evidence | `README.md:3-5` limits the scripted-year artifact to reproducibility evidence; no forks-specific driver or profit figure. |

**Evidence matrix:** state-derived cost stack — source-verified; continuity — source-derived, not probed; entity profit — **not verifiable**; guard codes — source-verified only.

**Finding FRK-03 (Medium):** add a seed-1 driver/lens publishing recomputed forks margin and year-2 continuity. **Regressions:** positive — lens shows positive recomputed entity margin with persistent hours; negative — forged price/gain cannot change it.

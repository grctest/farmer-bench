# Stage 10 — Profit, invariants and repeatability (`skid_loader_blade`)

**Stage verdict: Not verifiable for economics; technical support partially functional.**

| Gate | Evidence |
|---|---|
| Cash stack (source) | Catalog buy/lease prices (`registry/machinery.ts:923-925,1736-1765`); switch time only at configure; 5 L/h from blade's stamped 70 L tank (`machinery-system.ts:100-106`); service fee (`runScheduledMaintenance`); repair quote (`repairQuoteCents`); resale less 3% commission and 15,000¢ transport. |
| Construction value (source) | One construct completion restores 10 condition points to a structure (`infrastructure-assets.ts:89,940-1008`); structure condition/resale is priced in scoring's structure bucket. No blade-specific grading or snow rate exists (BLF-05). |
| Invariants | Tick and persisted-read invariant hub (`invariants.ts:1084,1271-1279`); balanced ledger postings (`ledger.ts:141-168`). |
| Year-2 persistence | Hours/condition/fuel/lay-up/construct stamps are persisted fields with no year reset found — source-plausible, not probed. |
| Harness faults | No run executed; none observed. |
| Economic evidence | `README.md:3-5` limits the scripted-year artifact to reproducibility evidence; no blade-specific driver or profit figure. |

**Evidence matrix:** cost stack state-derived — source-verified; condition/hours continuity — source-derived, not probed; entity profit — **not verifiable**; guard failures — source-verified codes only.

**Finding BLF-03 (Medium):** add a seed-1 entity driver/lens publishing recomputed blade margin and year-2 continuity. **Regressions:** positive — lens shows positive entity margin with persistent hours; negative — caller price/gain overrides cannot alter it.

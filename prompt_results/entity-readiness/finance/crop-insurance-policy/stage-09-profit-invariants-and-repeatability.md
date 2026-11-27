# Stage 9 — Profit, invariants and repeatability (`crop insurance policy`)

**Stage verdict: Not verifiable for economics; technical support partially functional.**

| Gate | Evidence |
|---|---|
| Cash flows (source) | Premium billed on `premiumDueDay` at farmer-paid share (`finance/insurance-night.ts:72-100`); indemnity at day 365 from measured shortfall (`:233-238`); prevented-planting settled via `settlementSweepsNight` (`finance/lending-night.ts:112`); appeals can restore a denied amount (`insurance-engine.ts:407+`). |
| Invariants | `assertInsuranceState` forbids a payout without a noticed/documented covered claim; ledger balance on every posting. |
| Year-2 continuity | `coverageYearIndex`, `settledYear`, claim stamps and denial records persisted with no year reset found — source-plausible, not probed. |
| Harness faults | None observed; no run executed. |
| Economic evidence | `README.md:3-5` limits scripted-year artifact to reproducibility evidence; no insurance-specific driver or published net indemnity figure. |

**Evidence matrix:** state-derived cash stack — source-verified; continuity — source-derived, not probed; entity profit — **not verifiable**; guard codes — source-verified only.

**Finding CI-03 (Medium):** add a seed-1 insurance driver/lens publishing recomputed premium-minus-indemnity cash and two-year claim/hold continuity. **Regressions:** positive — recomputed cash matches ledger; negative — a forged claim amount cannot change it.

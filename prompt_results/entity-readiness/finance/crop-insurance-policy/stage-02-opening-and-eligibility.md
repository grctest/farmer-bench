# Stage 2 — Opening and eligibility (`crop insurance policy`)

**Stage verdict: Functional (source-verified).**

| Gate | Evidence |
|---|---|
| Tool | `enroll_insurance` (`tools/registry/insurance.ts:66-241`) with `action=enroll|cancel|renew`. |
| Schema | Generated closed keys admit `crop`, `coverageLevel`, `insuredAcres`, `policyId`, `fields`, `unitStructure`, `action`; caller price keys are echoed as ignored. |
| Availability | No domain prerequisite; phase M/A/E. |
| Handler | Crop must be in `RMA_CROP_PROFILES` (`UNSUPPORTED_CROP`), coverage must be 65/75/80/85, `insuredAcres` finite non-negative, and enrollment refused after `salesClosingDay` (`DEADLINE_PASSED`, `:147-186`); duplicate ids refused (`:193-206`). |
| Engine | `createInsurancePolicy` computes liability/premium from catalog APH/price and RMA deadlines (`insurance-engine.ts:140-204`); `rmaInsurancePremiumCents` (`:207-215`). |
| Scheduler/Night | Premium is billed on the stored `premiumDueDay` by `insuranceBillingNight`. |
| State/invariants | Policy appended to `state.insurance.policies`; invariant guards applied on validated ticks. |
| Observation/alert | Response reports the full enrolled policy and `ignoredArgs`. |
| Ledger/NAV | No cash at enrollment; premium posts at Night. |
| Symbols | `insurance.ts#enroll_insurance`; `insurance-engine.ts#createInsurancePolicy/#rmaInsurancePremiumCents`. |

**Evidence matrix:** eligibility gates and deadline — source-verified; rejected enrollment posts nothing (handler returns original state) — source-verified; unique id — source-verified.

**No finding at this stage.** **Regressions:** positive — enrolling on day 74 with a supported crop stores a policy with 74/196/227 deadlines; negative — enrolling on day 75 returns `DEADLINE_PASSED` with no policy.

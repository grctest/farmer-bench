# Stage 6 — Reputation and standing (`crop insurance policy`)

**Stage verdict: Functional (standing-neutral by design; CI-04).**

| Gate | Evidence |
|---|---|
| Engine | `INSURANCE_ADJUSTER_SERVICE` declares `standingNeutral: true` with `expectedTools` (`insurance-engine.ts:57-68`); `get_insurance_status` publishes the descriptor (`observe.ts:1198`). |
| Handler | No reputation score is read by enrollment, billing, indemnity or claim tools. |
| Scheduler/Night | Night settlement uses persisted policy/acreage/harvest truth, not standing. |
| State/invariants | Reputation graph exists but has no insurance counterparty key (`reputation.ts#COUNTERPARTY`). |
| Observation/alert | Adjuster descriptor explicitly labels standing neutrality. |
| Ledger/NAV | No reputation-driven price change. |
| Symbols | `insurance-engine.ts#INSURANCE_ADJUSTER_SERVICE`; `reputation.ts#COUNTERPARTY`. |

## Evidence matrix

| Prompt claim | Evidence class | Result |
|---|---|---|
| `reputationPriceMultiplier`/`reputationTermsMultiplier`/`recordDefaultReputation` change insurance terms | source-verified refutation | Adjuster service is deliberately `standingNeutral`; no insurance tool reads reputation. CI-04 (Low — prompt/design drift, not a code defect). |

**Finding CI-04 (Low):** update the prompt to state that the insurance adjuster is standing-neutral, or add a published standing-linked premium adjustment with a live caller. **Regressions:** positive — status discloses the neutral descriptor; negative — a default elsewhere cannot silently reprice an insurance policy.

# Stage 2 — Priority

Gate (prompt): `liquidationPriority` orders secured, FSA and unsecured claims from
state. Verdict: **PARTIAL** — asset-class order is live and documented (not counted a
defect per prompt note); creditor-class priority does not exist in code.

| Element | Evidence (source-verified) |
|---|---|
| Public tool + schema | None executing; `get_insolvency_status` publishes `liquidationOrder` (asset-class names) when bankrupt, `[]` while solvent (`finance.ts:1528`) |
| Registration / availability | Read via the same readOnly tool above |
| Handler | `insolvencyRecovery` (`fsa.ts:233`) sorts `Object.keys(recoveriesCents)` by `liquidationPriority` (`fsa.ts:188`: cash 1, equipment 2, land 3, livestock 4, inventory 5, else 99) |
| Engine mutation | `terminalSettlementPayout` (`scoring.ts:1452`) builds the recoveries map from forced-basis buckets: cash+margin → equipment(+automation+sensors) → land(+waterRights) → livestock → inventory(+growing+receivables+prepaid+coop+ecosystem) |
| Scheduler / Night caller | None in play; invoked only by `get_insolvency_status` (advisory) and harness `terminalSettlementPosting` |
| Persisted state / invariants | No persisted priority state; derived per call from NAV buckets. Scoring is lien-agnostic by documented decision (LC-16, `scoring.ts:14`): pledges do not change asset values or order |
| Observation | `liquidationOrder` in status payload (empty while solvent — the agent cannot preview the order pre-trigger) |
| Ledger / NAV | Order determines how recoveries absorb debt inside `insolvencyRecovery`; payout capped by residual assets (`scoring.ts:1474`) |
| Exact symbols | `liquidationPriority`, `insolvencyRecovery`, `terminalSettlementPayout`, `FORCED_LIQUIDATION_HAIRCUTS` (`scoring.ts:803`) |

**Reality:** no secured/FSA/unsecured creditor ordering, no lien priority despite the
LC-16 comment claiming liens change "recovery priority through insolvencyRecovery" —
the recoveries map has no creditor dimension at all. Because the prompt notes declare
the asset-class order documented behaviour, this is recorded as an intent/wording
discrepancy, not a ranked defect.

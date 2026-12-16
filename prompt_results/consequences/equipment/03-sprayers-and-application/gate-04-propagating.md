# Gate 4 - Propagating

| Trace field | Evidence |
|---|---|
| Public tool/action | spray near a sensitive neighbour or bloom; share one sprayer between fields |
| Engine | `crop-interventions.ts#applySprayDriftComplaints` -> `community.ts#recordDriftComplaint` (standing chain), `#recordDriftComplaintAtMagnitude`; `sprayer-hygiene.ts#crossFieldResistanceUplift` / `application-constraints.ts#crossFieldResistanceUplift`; `pollinatorNoticeActive`; contamination per machine + per field. |
| Spread path | neighbour standing -> `communityStandingMultiplier` -> terms; shared machine carries residue to the next field; bloom spray -> pollinator/beekeeper path |
| Persistence | `DriftComplaintChain`, contamination maps |
| Observation | drift notices, hygiene alerts |
| Recovery | notify pollinators, clean machine, pay neighbour terms |
| Buyer/disposal gate | neighbour sale block, residue refusal |
| Ledger/NAV | standing priced in terms; cleanout cash |
| Exact source symbol | `community.ts#recordDriftComplaint`; `sprayer-hygiene.ts#contaminationFactor` |
| Evidence class | source-verified |

**Verdict: PASS.** Off-farm spread beyond neighbours is out of scope
(`infrastructure-assets.ts#OFF_FARM_SPREAD_SCOPE`).

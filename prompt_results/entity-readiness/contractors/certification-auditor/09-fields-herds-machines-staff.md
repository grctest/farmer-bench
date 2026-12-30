# 9. Interaction with fields, herds, machines and staff

**Stage verdict: PASS (source-verified) — certification couples through records, not work orders or labour; every sale outlet reads the same persisted state.**

Enrolment reads field/herd state for its practice gate and requires completed field/herd work for dated records, but creates no work orders, consumes no machine capacity, charges no labour hours and never mutates inventory. All sale paths resolve the same persisted `extendedSystems.certifications` state.

## Trace

| Element | Finding | Source symbol | Evidence |
|---|---|---|---|
| Field/herd coupling | `certificationPracticeReady` checks commodity acreage, welfare standard, grazing/forage, pollinator habitat/low-drift ticket; `certificationEvidenceCorroborated` needs a completed field work order (matching day+year) or a dated herd procedure | `certifications.ts#certificationPracticeReady`, `#certificationEvidenceCorroborated` | source-verified |
| No labour / work-order mutation | `apply_certification` and `log_certification_record` add only `extendedSystems.certifications` and (for enrolment) a ledger entry; no scheduler order, no labour reservation, no machine slot | `registry/certification.ts` | source-verified |
| No inventory mutation | Enrolment does not touch `state.inventory`; sales run the normal lot settlement | `registry/certification.ts`; sale handlers | source-verified |
| Shared gate | All sale outlets call `resolveCertificationSale` against persisted applications: `sell_spot`, `sell_forage`, `send_to_processing`, `sell_direct`, `settle_elevator`, `settle_specialty_contract`, `sell_product` | the seven call sites | source-verified |
| Channel requirement | `sell_direct` also gates `requires_certification` on `activeCertifications`; only `food_hub` declares `local_csa` | `market-channels.ts:591-613`; `markets.json` | source-verified |
| No premium double-count | One `(1 + pct/100)` multiplication per sale outlet; the cumulative units ledger caps split sales | `certifications.ts#resolveCertificationSale` | source-verified |
| Machines | No machine requirement anywhere in the certification path | `certifications.ts` | source-verified |

## Evidence matrix

| Gate | Result | Evidence class | Notes |
|---|---|---|---|
| Exposed | PASS | source-verified | Certification tools and sale tools |
| Reachable | PASS | source-verified | Records reachable through normal field/herd work |
| Executed | PASS (source-read) | source-verified | No hidden labour or machine dependency |
| Effective | PASS | source-verified | Same persisted status for every outlet |
| Observable | PASS | source-verified | `recordsComplete`/`enablingTool` guide the next action |
| Settled/durable | PASS | source-verified | State-driven |
| Repeatable/economical | NOT VERIFIED | — | No runtime probe |

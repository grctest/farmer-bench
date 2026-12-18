# Stage 9 - Interaction with fields, herds, machines and staff

Audit context: seed `farmbench-audit-certification-auditor-02`; ruleset
`realism_v1`; opening `standard`; horizon 365 days / 1,460 ticks. No runtime
probe (not re-probed).

## Gate

Certification touches fields, herds and sale channels through records, not
work orders or machine capacity. No hidden labour dependency. Enrolling must
not silently mutate inventory. Every sale outlet must see the same
certification status so a premium cannot be claimed twice.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Practice gate reads fields/herds | `src/farmbench/engine/certifications.ts:441-524` `certificationPracticeReady`: commodity acreage/field history for organic/local, herds + `farmMeetsWelfareStandard` for welfare, grazing/forage for grass-fed, habitat/low-drift work for pollinator | source-verified |
| Pollinator reads work orders, not creates them | `certificationLowDriftTicketRecorded` (`:371-397`) requires a completed `spray_field` work order with buffer >= `POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` (15), a stop rule and a confirmed read-back; `certificationHabitatWorkRecorded` (`:399-433`) reads ecosystem records or the operations log. Neither tool creates a work order. | source-verified |
| No labour requirement for enrollment | `apply_certification` charges no owner hours, workers or machine time (`registry/certification.ts:103-251`); it only reads practice state | source-verified |
| Enrolling does not mutate inventory | The handler writes only `ledger`, `finance.cashCents` and `extendedSystems.certifications` (`:221-230`) | source-verified |
| Herds are not mutated | Enrollment reads `state.livestock` and `farmMeetsWelfareStandard`; no herd write | source-verified |
| Machines are not touched | No machinery read or write in the certification handler; the pollinator gate reads an existing work order's effect data | source-verified |
| Sale status is shared | Every major outlet resolves the same `activeCertifications`/`resolveCertificationSale` from persisted state | source-verified |
| One outlet bypasses it | Night limit-order fills call `sellSpotLot` with the spot quote and no certification resolution (`src/farmbench/engine/market-system.ts:1784-1811`); forward-contract delivery likewise settles a locked price without certification (`marketing-contracts.ts`) | source-verified (CERT-16) |
| No double premium | One resolution per sale; multiple programs take the max (`certifications.ts:294-333`) | source-verified |

## Full trace

| Trace element | Value | Evidence class |
|---|---|---|
| Public tool/action | `apply_certification`, `log_certification_record`, sale outlets | source-verified |
| Exact schema | apply: certification aliases, acres, confirm, answers, notes; no field/herd/work-order arguments | source-verified |
| Registration / availability predicate | `M/A/E`; no predicates | source-verified |
| Handler | `certification.ts:83-388`; sale handlers | source-verified |
| Engine mutation | `certificationPracticeReady`, `createCertificationApplication`, `recordCertificationPractice`, `certificationCoversCrop` (:234-243), `certificationPremiumPct` | source-verified |
| Scheduler/Night caller | No work order or scheduler mutation from certification; the pollinator gate reads completed scheduler work | source-verified |
| Persisted state and invariants | `extendedSystems.certifications.applications`; no inventory/livestock/machinery write | source-verified |
| Observation / alert | Welfare/grass-fed cards (`observe-views.ts:1102-1245`); credentials slice; transition deadline | source-verified |
| Ledger / NAV settlement | Fee only; premium in sale revenue | source-verified |
| Exact source symbols | `certifications.ts#certificationPracticeReady`, `#certificationLowDriftTicketRecorded`, `#certificationHabitatWorkRecorded`, `#POLLINATOR_LOW_DRIFT_MIN_BUFFER_M` | source-verified |
| Evidence class | source-verified | - |

## Assessment

**Pass with an outlet caveat.** Certification is record- and state-based: it
reads fields, herds and completed spray work but creates no work orders, charges
no labour, and mutates neither inventory nor livestock on enrollment. The
pollinator program is the only place where a completed field operation is
required as practice evidence, and that is a read of persisted work rather than
a hidden labour booking. The caveat is outlet consistency: the same certified
lot can pay a premium at spot and none through a Night limit-order fill
(CERT-16). No double-premium path was found.

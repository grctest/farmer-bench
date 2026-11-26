# Stage 12 — Failure modes

Persona: seed `1`, `standard`, canonical opening, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Trace element | Exact source symbol (file:line) | Verified reality | Evidence class |
|---|---|---|---|
| Public tool / action + exact schema | `spray_field` `field-work.ts:118-136`; `activate_work_order`, `resume_work_order`, `cancel_work_order` (`lat.md/tool-domains.md:25-29`); `manage_workforce action=certify`; `manage_sprayer action=clean` | All four failures have a public tool path | source-verified |
| Registration / availability predicate | Single entries in `fieldWorkToolEntries`, `schedulerToolEntries`, `workforceToolEntries`, `sprayerHygieneToolEntries` | No duplicate registrations | source-verified |
| Handler | `createSprayWorkOrder` `registry-work-orders.ts:893-1204`; activation cert/REI gates `registry-work-order-activation.ts:216-252,425-448`; `applySprayWorkOrder` `crop-operations.ts:867-904` | Guard paths return codes, not silent success | source-verified |
| Engine mutation | 1) label violation → `recordViolation` `work-order-label-checks.ts:196` + over-rate damage `crop-operations.ts:710-721`; 2) uncalibrated → waste ledger `machinery-system.ts:660-677`; 3) drift → `recordNeighbourComplaint` `crop-interventions.ts:293`; 4) missed REI → `field.rei` stamp `crop-operations.ts:674-681` + activation block `activation.ts:425-448` | All four produce persisted effects | source-verified |
| Scheduler / Night caller | `runScheduler` pause/requeue `scheduler/index.ts:369-886`; `advanceWorkOrder` label/zone gates; Night compliance sweep `src/farmbench/engine/compliance.ts:728-810`; `failCropSettlement` `scheduler/index.ts:114-143` | Failed/settlement-fault orders close safely | source-verified |
| Persisted state + invariants | Violations, field.rei, neighbourhood standing, ledger rows survive ticks; `assertStateInvariants` `tick.ts:103` | Durable | source-verified |
| Observation / alert | `SPRAY_DRIFT_COMPLAINT`, `SPRAY_STOP_BREACH`, `SPRAYER_UNCALIBRATED`, `NOT_CERTIFIED`, `REGULATORY_BLOCK`, `CROP_SETTLEMENT_FAILED` | Specific rejection codes and notices | source-verified |
| Ledger / NAV settlement | Penalty posting `compliance.ts:753-775`; waste/breach `crop-operations.ts:807-830`; no chemical cost erased on a guard failure; standing loss scored `scoring.ts:366-377` | No money minted on failure | source-verified |

## Full trace

- **Failure 1 — label violation.** Over-rate or under-rate is recorded as `spray_label` violation (`work-order-label-checks.ts:198-206`), priced at Night and damages the field when over 1.5× label (`crop-operations.ts:532-535,710-721`). Recovery: re-spray within label via a new `spray_field` order. **Guard failure:** the advertised hard block is caller-controlled (SH-01), so a violation is booked by default; it is not silent (violation + damage + penalty).
- **Failure 2 — uncalibrated over-application.** Overdue calibration posts `crop_protection`/`cash` waste and a `SPRAYER_UNCALIBRATED` notice (`machinery-system.ts:660-688`). Recovery: calibrate the sprayer via the machinery tool and rebook. Applied crop rate is not changed (SH-11).
- **Failure 3 — drift complaint.** Seeded deposition roll → `recordNeighbourComplaint`, standing −8..−12, NAV loss, notice. Recovery: apology/standing repair is **not** a public tool — `adjustNeighbourStanding` has no agent-facing verb (community tool registry exposes reports/status/claims, not a direct standing edit). This is a recovery gap (documented in `findings-and-fixes.md` as part of SH-06/SH-07 family; no separate ID assigned because the prompt's named recovery examples include apology/standing repair).
- **Failure 4 — missed REI.** REI is stamped on the field at settlement and blocks entry/activation from state truth; a supervisor override is an optional caller flag at activation. `reiEntryOutcome`/`REI_OVERRIDE_MODES` are unwired (SH-10), so the "logged consent → illness" branch has no live caller.
- **Rollback / idempotency.** `failCropSettlement` converts a completed order's settlement fault into a persisted reason + notice (`scheduler/index.ts:114-143`); dispatcher `invokeBatch` is transactional; idempotency keys bind tool+args+phase+round (`dispatcher.ts:774-792`).
- **Observation / ledger.** Guard failures emit specific codes; no crop quality is minted by a failed review (`settleWorkerPay` withhold), no chemical cost is erased, standing changes persist.

## Seven gates

| Gate | Result | Why |
|---|---|---|
| Exposed | Pass | Public recovery verbs for certify/clean/rebook exist |
| Reachable | Partial | Standing-repair verb absent; hard gates bypassable (SH-01) |
| Executed | Pass | Guard code runs |
| Effective | Partial | Three of four failures consequential as advertised; REI override branch unwired (SH-10) |
| Observable | Pass | Specific codes/notices |
| Settled | Pass | No silent no-op or money erasure |
| Repeatable | Not re-probed | — |

## Stage verdict

**Partially functional.** All four named failures leave real state and cost traces, and guard paths generally fail safely. The weak points are the caller-controlled "hard" booking gates, the unwired REI-override helper, and the absence of a public standing-repair action after a drift complaint.

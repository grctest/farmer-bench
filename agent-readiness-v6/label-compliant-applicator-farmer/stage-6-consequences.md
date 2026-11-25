# Stage 6 — Consequences — label-compliant applicator

## Stage verdict

Partially functional.

## Scope

Completed-spray REI closure, `SAFETY_BLOCK`, supervisor-override illness/WPS consequences, drift complaints and standing, efficacy loss, resistance accumulation, inventory/ledger cost and PHI harvest handling.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | activation `activate_work_order`, `spray_field`; phase M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | override ack keys via `reiOverrideConsequence` inputs | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`, phase gating | Enforced | source-verified |
| Handler | `applySprayWorkOrder` `crop-operations.ts:867`; `applySprayDriftComplaints` `:780` | Real handler | source-verified |
| Engine mutation | REI via `reiUntilTickFromHours` `:654`; `reiEntryBlocked`/`reiOverrideConsequence` now called in activation `:426,:453` | Mutates | source-verified |
| Scheduler / Night caller | `runScheduler` `scheduler/index.ts:343`; Night community pass | Runs | source-verified |
| Persisted state / invariants | field `rei`, standing, `assertStateInvariants` | Guarded | source-verified |
| Observation | drift/stop alerts in `observe-alerts.ts` | Observable | source-verified |
| Ledger / NAV / scoring | `recordViolation` `compliance.ts`; `driftComplaintRisk` `community.ts:291` now called from `registry/community.ts:762`; NAV via `scoreFarmRun` | Settled | source-verified |

## Positive path

Completion closes REI for the label interval (`reiUntilTickFromHours`, `application-constraints.ts:1015`), records mode-of-action resistance via `resistanceFactorAfterSpray` (now called by `agronomy.ts:262`, `pests.ts:597`), and routes complaints through `recordNeighbourComplaint` (`community.ts:266`) into standing. Supervisor override consequences now flow through `reiOverrideConsequence` at activation.

## Negative / guard path

Inside REI, `reiEntryBlocked` at activation returns `SAFETY_BLOCK` unless an override id is logged. Community-standing damage from a complaint is not priced into any spray or input after the fact: `driftComplaintRisk` is published in a read tool, not consumed as a settlement multiplier. No gated-versus-ungated persona A/B was executed.

## Exact citations

- `src/farmbench/engine/crop-operations.ts#applySprayWorkOrder` (`:867`)
- `src/farmbench/engine/application-constraints.ts#reiUntilTickFromHours` (`:1015`)
- `src/farmbench/tools/registry-work-order-activation.ts` (`:426`, `:453`)
- `src/farmbench/engine/crop-interventions.ts#reiEntryOutcome` (`:324`)
- `src/farmbench/engine/community.ts#driftComplaintRisk` (`:291`)
- `src/farmbench/engine/compliance.ts#recordViolation`

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| L-06 | Medium | `driftComplaintRisk` is read-only; a complaint does not reprice a later spray or input through standing. |

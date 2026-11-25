# Stage 1 — Orientation — acreage-report spot-check

## Stage verdict

Partially functional.

## Scope

Use `get_fsa_payment`, `get_field_status`, `get_observation` and `get_upcoming_obligations` to discover base acres, APH, planted history, filed acres, election/report/payment deadlines, stacking state and enabling tools before deadlines pass.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `get_fsa_payment` `finance.ts:1026`; obligations tool `finance.ts:118`; M/A/E | Exposed | source-verified |
| Provider schema / fallback / aliases | crop/year aliases admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs`; `availableToolsForState` | Enforced | source-verified |
| Handler | `fsaPaymentReadout` `engine/fsa.ts:58` | Real read | source-verified |
| Engine mutation | None (read-only) | N/A | source-verified |
| Scheduler / Night caller | Night payment/settlement pass | Runs | source-verified |
| Persisted state / invariants | program application keys | Guarded | source-verified |
| Observation | `namedDeadlines` `finance.ts:118`; `observe-alerts.ts:590-592` | Partial | source-verified |
| Ledger / NAV / scoring | no cash at orientation | N/A | source-verified |

## Positive path

`fsaPaymentReadout` publishes `plantedSource`, `grossPaymentCents`, `sequestrationCents` and `paymentCents` from the same `fsaPlantedAcresForCrop` evidence used by settlement, and `fsaSignupOpen(state.clock.day)` is now published (`fsa.ts:108`). `get_upcoming_obligations` adds named FSA deadlines from `FSA_ENROLMENT_DEADLINE_DAY`, `FSA_ACREAGE_REPORT_DEADLINE_DAY` and `FSA_PAYMENT_DAY` (`finance.ts:130-132`).

## Negative / guard path

The `fsa_payment` named deadline uses `get_fsa_payment` as its enabling tool (`finance.ts:132`), a read-only action; the agent cannot file or correct a report from that hint. Perpetual `PROGRAM_APPLICATION_PENDING` notices also appear nightly once any application exists.

## Exact citations

- `src/farmbench/tools/registry/finance.ts#upcomingNamedDeadlines` (`:118`, `:130-132`)
- `src/farmbench/engine/fsa.ts#fsaPaymentReadout` (`:58`, `:108`)
- `src/farmbench/engine/observe-alerts.ts` (`:590-592`)
- `src/farmbench/engine/programs.ts#FSA_PAYMENT_DAY` (`:114`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| AR-03 | Medium | FSA payment deadline names read-only `get_fsa_payment` as enabling tool. |
| AR-02 | Medium | Perpetual pending-program notice appears nightly. |

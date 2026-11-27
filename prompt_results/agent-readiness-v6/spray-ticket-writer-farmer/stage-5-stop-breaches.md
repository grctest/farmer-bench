# Stage 5 — Stop breaches — spray-ticket writer

## Stage verdict

Partially functional.

## Scope

Compare the ticket cutoff with observed field weather before and during execution; determine whether the agent can stop/rebook safely or only discover a worked-through breach at completion; trace violation records, complaint routing, rebook labour/cash, notices and non-destructive retry.

## Evidence chain

| Link | Current source | Status | Evidence |
|---|---|---|---|
| Registry entry + phase | `get_spray_stop_status` `observability.ts:1327`, phase `*` | Exposed | source-verified |
| Provider schema / fallback / aliases | `stopRule` with `windKphMax`, `rainRisk` admitted | Admits keys | source-verified |
| Dispatcher validation | `validateToolArgs` | Enforced | source-verified |
| Handler | `observability.ts:1357` computes breach preview; `crop-operations.ts:765` prices at completion | Real handler | source-verified |
| Engine mutation | `priceSprayStopBreach` `spray-ticket-terms.ts:266`; rebook debit at `SPRAY_STOP_HOURLY_COST_CENTS` | Mutates cash | source-verified |
| Scheduler / Night caller | `runScheduler` completion | Runs | source-verified |
| Persisted state / invariants | `SPRAY_STOP_BREACH` notice, violation record | Guarded | source-verified |
| Observation | breach preview + `get_spray_stop_status` alert | Observable | source-verified |
| Ledger / NAV / scoring | rebook cost posted once | Settled | source-verified |

## Positive path

Before booking, `get_spray_stop_status` runs `weatherForSprayStop` and `sprayStopBreach` to preview a wind/rain stop. At completion `priceSprayStopBreach` computes a rebook debit and emits `SPRAY_STOP_BREACH`, so a worked-through breach has a persisted cost.

## Negative / guard path

There is no public action that stops an already-activated order mid-execution from the ticket cutoff; the agent must read the preview and avoid booking. A breach discovered only at completion is priced, not prevented, and the notice names `get_spray_stop_status` as the forward guard.

## Exact citations

- `src/farmbench/tools/registry/observability.ts#get_spray_stop_status` (`:1327`)
- `src/farmbench/engine/spray-ticket-terms.ts#sprayStopBreach` (`:241`)
- `src/farmbench/engine/spray-ticket-terms.ts#priceSprayStopBreach` (`:266`)
- `src/farmbench/engine/crop-operations.ts` (`:765`)

## Evidence labels

source-verified; no runtime probe.

## Stage findings

| ID | Severity | Finding |
|---|---|---|
| S-05 | Medium | No mid-execution stop action; breach is priced at completion, not prevented by a public tool. |

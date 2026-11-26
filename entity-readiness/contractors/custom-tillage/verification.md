# Verification — `till` custom-hire entity audit

## Persona and scope record

- Seed: `farmbench` fallback used by the handlers when no run seed is supplied (`src/farmbench/tools/registry/machinery.ts#get_machinery_status` :191, `#get_contractor_market` :852-853, `#hire_contractor` :1010-1011). A real agent run supplies a fixed seed via `createRun`; no such probe was run.
- Ruleset: `standard`.
- Opening scenario: shipped opening state with a non-energy field, cash, and `runConfig.allowExternalLabor !== false` (`src/farmbench/engine/labour-management.ts#externalLaborAllowed` :127-130).
- Horizon: 365 days / four phases (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`).
- Scope: only the `till` hireable service and the field/residue/soil/machine/worker/settlement systems it directly depends on. `tiling` drainage, `plant`, `drill`, `combine_harvest`, custom-hire ancillary income (`custom-job-market.ts`) and custom harvest crews (`harvest-logistics.ts#bookCustomCrew`) were examined only where a shared helper conflates them with `till` (CT-04).

## What was and was not run

- **Run:** direct reads of current `src/` files (all line numbers cited are from this tree), `lat locate`/`lat search` attempt (semantic search unavailable → direct reads used), and read-only `grep`/JSON inspection of `input-schema-fallbacks.json` for schema parity.
- **Not run:** `bun test`, `bun run check` or any full check chain, live model providers, and dispatcher probes. No tool was invoked against a live `createSession`/`invokeTool` path. No source, test, catalog, config, `lat.md/` or sibling folder was modified.
- Consequence: **runtime is not re-probed**. No claim in this audit asserts that a dispatcher path succeeds at runtime. All implementation claims are `source-verified` (or `committed-artifact` where explicitly noted), not `runtime-probed`.

## Label key

- **source-verified** — read from current `src/` at the cited `file:line` during this audit.
- **committed-artifact** — a dated repository or `lat.md/` statement used for design intent/reference economics only, not proof of today's behavior.
- **runtime-probed** — none in this audit.
- **historical** — prior audit material; not used to establish status (no prior audit consulted for status).

## Gate-by-gate rationale (whole entity)

| Gate | Result | Rationale |
|---|---|---|
| Exposed | Pass | Exactly one `hire_contractor`, one `get_contractor_market`, one `cancel_contractor_booking` registration in `machinery.ts#machineryToolEntries`; `till` appears once in `CONTRACTOR_SERVICES`. Partial schema weaknesses are CT-06/CT-07. |
| Reachable | Pass | `availableToolsForState` + dispatcher enforce phase `M/A/E` and `externalLaborAllowed`; field/acres/cash/capacity checked before mutation. |
| Executed | Pass (source) | Synchronous `applyFieldOperationCompletion` call and Night `settleDueContractorBookings` caller are live; not runtime re-probed. |
| Effective | Partial | Real residue/compaction/soil state changes and single ledger postings; no-till (CT-01), trafficability (CT-03), `tiling` (CT-04) and acreage (CT-16) defects materially weaken the advertised loop. |
| Observable and recoverable | Partial | Rejection codes exist for capacity/field/rate/phase, and quotes are published by two tools; observation lacks quote surface, booking detail and enabling alerts (CT-11, CT-12), and the rebook hint is not crew-day-fit aware (CT-05). |
| Settled and durable | Pass | Ledger, cash, field state, booking seam, machinery wear and standing persist through `tick.ts#runTick` + `assertStateInvariants`; no second charge on work-order completion. |
| Repeatable and economical | Not verifiable | No authorized fixed-seed dispatcher probe; no `till`-specific counterfactual/margin artifact; whole-farm seed results do not establish this service's profitability. |

## Verdicts

- **Overall: Partially functional.** The end-to-end mutation/settlement chain for `till` is present in source, but required compliance gates and observability are incomplete, and no runtime proof was authorized.
- **Technical support: Partially functional.** Real field effect, capacity pool, rate curve, cancellation penalty and Night settlement are wired; no-till and trafficability refusal, honoured-booking standing, integer acreage and complete observation are not.
- **Economic viability: Not verifiable.** No fixed-seed 365-day service-level probe; README/CHANGELOG committed artifacts describe whole-farm seed outcomes only.

## Finding coverage

- High (5): CT-01, CT-02, CT-03, CT-04, CT-16.
- Medium (8): CT-05, CT-06, CT-07, CT-09, CT-10, CT-11, CT-12, CT-14.
- Low (4): CT-08, CT-13, CT-15, CT-17.
- Critical (0): no money mint, harness-crash guarantee, duplicate registration or id collision was proven from source; CT-16 can degrade to a harness fault for particular rate values but is not deterministic.

## Source-first confirmation

Findings were formed from current `src/` before any prior audit material was consulted. `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md` and `navigation.md` were read as the current implementation map; `plans/` and `deferred/` were not used for status. No runtime success is inferred from committed artifacts or historical reports.

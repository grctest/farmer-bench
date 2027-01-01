# The work-order-lifecycle farmer — audit report

Audit of FarmBench under one narrow systems lens: **status transitions are legal and terminal orders cannot be rebound**.
Prompt: `prompts/extra-prompts/operations/03-work-order-lifecycle-farmer.md`.
Tree audited: commit `412ab859d` (2026-12-28) on 2026-12-29.

## Verdict

**Pass — the work-order lifecycle is live and correct at the engine and public dispatcher boundary, and all 10 findings (3 medium, 7 low) are fixed in the current tree.**

- `runtime-probed` (seed 1, short horizon, dispatcher): a `till` order ran `proposed → active → paused_operator → active → complete`; every attempted off-list transition on a terminal order was refused with a domain code (`LIMIT_REACHED` / `VALIDATION_ERROR`), `harness: false`, state hash unchanged, `session.harnessErrors === 0`.
- `source-verified`: the status table `ALLOWED` in `src/farmbench/engine/scheduler/work-orders.ts` is the single guard behind every lifecycle helper; `WORK_ORDER_STATUSES` is complete for every runtime caller and enforced by `assertWorkOrders` (`src/farmbench/engine/state/invariants.ts`).
- Closed findings: winterise no-machine completion and fish harvest now route through `completeWorkOrder`/`assertTransition`; lifecycle guards return `FarmBenchError` domain codes rather than `TypeError` → `HARNESS_ERROR`; `start_work_order` rejects non-executable operations; terminal orders are immutable through advisory tools and activation gates refuse terminal status before machine gates; one shared terminal-status set and transition table drives observation; orphan helpers were removed and docs corrected; observations publish `allowedTransitions` and a bounded `recentlyCompletedWorkOrders` slice.
- Verification: regression tests `tests/unit/engine/work-order-lifecycle-farmer.test.ts` (10 pass), existing lifecycle tests (10 pass), and refreshed seed-1 probes in [probes/](probes/). Exact commands and results are in [verification.md](verification.md).
- Year-scale: the live 365-day dispatcher year was **not** run here (≈10 s/simulated day). Year-scale evidence is the committed 365-day seed-1 reference artifact `docs/reference/scripted-year-baseline.json` (seed 1: `outcome: completed`, terminal NAV 12,064,668¢, `finalHash 362bcd64…`), whose driver invokes `activate_work_order` through the dispatcher. The reference runner now emits bounded lifecycle counters when regenerated; the committed artifact is unchanged and remains schema-compatible. See [verification.md](verification.md).

## Report contents

| File | Stage (prompt §3) |
|---|---|
| [01-orientation.md](01-orientation.md) | 1. Orientation — status and operations visible before acting |
| [02-status-vocabulary.md](02-status-vocabulary.md) | 2. Status vocabulary — is `WORK_ORDER_STATUSES` the runtime set |
| [03-operation-vocabulary.md](03-operation-vocabulary.md) | 3. Operation vocabulary — is `WORK_ORDER_OPERATIONS` the accepted set |
| [04-legal-transitions.md](04-legal-transitions.md) | 4. Legal transitions — every documented operation moves a permitted edge |
| [05-illegal-transitions.md](05-illegal-transitions.md) | 5. Illegal transitions — refused as domain errors, not crashes |
| [06-terminal-rebinding.md](06-terminal-rebinding.md) | 6. Terminal rebinding — done/cancelled cannot be rebound |
| [07-completion.md](07-completion.md) | 7. Completion — `completeWorkOrder` settles once and fixes terminal |
| [08-evidence-settlement.md](08-evidence-settlement.md) | 8. Evidence and settlement — fixed-seed year evidence |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and file/symbol fixes |
| [verification.md](verification.md) | Evidence classes, probe inventory, and limitations |

## Evidence classes used

- `source-verified` — the cited source file/symbol was read and its live caller chain checked in this tree.
- `runtime-probed` — a fixed-seed (`--seed 1`) dispatcher probe in [probes/](probes/); script and `.out` are committed.
- `unit-test` — repo tests run in this audit (`tests/unit/engine/work-orders.test.ts`, `tests/unit/engine/work-order-lifecycle-property.test.ts`).
- `committed-artifact` — a committed record from an earlier full run (`docs/reference/scripted-year-baseline.json`).

## Probe inventory

- `probes/probe-lifecycle.seed1.ts` / `.out` — lifecycle walk, refusals, terminal rebinding, terminal advisory mutations.
- `probes/probe-vocabulary.seed1.ts` / `.out` — status/operation vocabularies, full transition matrix, `classifyToolError` seam.
- `probes/probe-settlement.seed1.ts` / `.out` — completion settlement, exactly-once over later ticks, observation filtering.

## Out of scope

Farmer home life, post-death succession, nutrient/market tech trees (except where the lifecycle directly changes them).


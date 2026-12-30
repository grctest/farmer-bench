# The work-order-lifecycle farmer — audit report

Audit of FarmBench under one narrow systems lens: **status transitions are legal and terminal orders cannot be rebound**.
Prompt: `prompts/extra-prompts/operations/03-work-order-lifecycle-farmer.md`.
Tree audited: commit `412ab859d` (2026-12-28) on 2026-12-29.

## Verdict

**Conditional pass — the legal-transition / terminal-immutability core is live and correct through the public dispatcher for seed 1; 10 findings remain (3 medium, 7 low).**

- `runtime-probed` (seed 1, short horizon, dispatcher): a `till` order ran `proposed → active → paused_operator → active → complete`; every attempted off-list transition on a terminal order was refused with a domain code (`LIMIT_REACHED` / `VALIDATION_ERROR`), `harness: false`, state hash unchanged, `session.harnessErrors === 0`.
- `source-verified`: the status table `ALLOWED` in `src/farmbench/engine/scheduler/work-orders.ts:578` is the single guard behind every lifecycle helper; `WORK_ORDER_STATUSES` is complete for every runtime caller and enforced by `assertWorkOrders` (`src/farmbench/engine/state/invariants.ts:1012`).
- Findings that keep this from a clean pass: one direct `proposed → complete` write outside `completeWorkOrder` (`registry-work-orders.ts`), one direct `active → complete` write that skips binding release (`animal-enterprises.ts`), lifecycle guards that throw `TypeError` → `HARNESS_ERROR` if ever reached from a tool, and a vocabulary that accepts non-executable operations in `start_work_order`.
- Year-scale: the live 365-day dispatcher year was **not** run (≈10 s/simulated day here). Year-scale evidence is the committed 365-day seed-1 reference artifact `docs/reference/scripted-year-baseline.json` (seed 1: `outcome: completed`, terminal NAV 12,064,668¢, `finalHash 362bcd64…`), whose driver invokes `activate_work_order` through the dispatcher. See [verification.md](verification.md).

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


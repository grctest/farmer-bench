# Verification — food-bank audit

## What was actually done

| Step | Status | Evidence class |
|---|---|---|
| Read full prompt `plan-prompt/workers-15-food-bank.md` | done | — |
| Read all non-test `lat.md/*.md` (excl. `tests/**`, `.cache/**`) plus root `README.md`, `CHANGELOG.md` | done — design intent only | committed-artifact |
| Formed findings from current `src/` before consulting prior audits | done | source-verified |
| Prior audits consulted for status | none (IDs/probes not reused) | — |
| `lat search` | attempted; no results (no LLM key) → used `lat locate`/direct reads | — |
| `bun test` / full check chain / live provider / dispatcher probe | **not run** (not authorized) | runtime not re-probed |
| Modified source, tests, catalogs, config or `lat.md/` | **none** | — |
| Touched sibling entity folders | **none** | — |

## Persona / evidence baseline used

- Seed `1`, ruleset `standard`, opening `standard` (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`), horizon 365 days / 1460 ticks.
- No driver executed; the committed scripted reference (`docs/reference/scripted-year-baseline.json`) is reproducibility evidence for the crop driver only and is not used to establish this outlet's behavior or profitability.

## Claim-label audit

- **source-verified**: all stage-matrix rows, all nine findings, all file:line symbols. Derived from direct reads of current `src/` during this session.
- **committed-artifact**: catalog entry `neighbours.json:62-71`; `NEIGHBOUR_KINDS`/schema `catalog/schemas.ts:615-622`, `:653`; committed design docs (intent only); reference baseline (explicitly not applied to this entity).
- **runtime-probed**: none. No statement in this folder asserts a dispatcher path succeeded.
- **historical**: none used. Prior audits were neither read nor treated as status evidence.
- Source-derived arithmetic in stage 12 (3,200 cents per +8 standing) is a source-verified consequence of `scoring.ts:230/366-377/526/587`; it proves an economic incentive exists, not that any run realized it.

## Trace-completeness check (required by prompt §3 / §4)

Every stage document contains, in the same structure: (1) evidence matrix with claim / evidence class / exact source symbol / result; (2) full trace covering public tool+schema, registration+availability predicate, handler, engine mutation, scheduler/Night caller, persisted state+invariants, observation/alert, ledger/NAV settlement, exact source symbols, evidence class; (3) seven-gate table. All 13 §3 stages are present.

Anchors verified across the trace:

- `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas`: `tools/registry.ts:380-429`, `:520-522`, `:586-643`.
- `availableToolsForState`: `tools/registry.ts:498-517`; community tools have no pending predicate.
- `validateToolArgs`/`normalizeToolArgKeys`: `runner/tool-validation.ts:39-71`; `tools/registry-types.ts:276-309`.
- `invokeTool`: `runner/dispatcher.ts:774-793` (idempotency), `:881` (`invokeToolCore`), `:1169` (validation), `:1385-1389` (handler call).
- Handler → engine mutation → Night: `tools/registry/community.ts:332-477`, `:553-665`; `engine/community.ts:214-260`, `:300-323`; `engine/finance/lifecycle-night.ts:17-22`, `engine/finance-system.ts:112`.
- Observation: `engine/observe.ts:1669`; `engine/observe-views.ts:1075-1081`, `:2161`; `engine/community.ts:753-774`, `:974-1005`.
- Ledger/scoring/invariants: `engine/ledger.ts:59-112`, `:132-159`; `engine/scoring.ts:311`, `:366-377`, `:526`, `:587`, `:656-678`, `:813`; `engine/state/invariants.ts:89`, `:130-131`, `:380-425`; `engine/state/invariants-community.ts:8-92`.
- Sale-settlement boundary: `engine/elevator.ts:271`, `:755`, `:1036`; `tools/registry/logistics.ts:561` — no donation caller.
- Safety authorities: `engine/food-safety.ts:42`, `:119`, `:297-320`, `:378` — no donation caller.

## Gate roll-up

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 | Partial | Partial | Pass | Pass | Partial | Pass | Pass |
| 2 | Partial | Pass | Pass | Fail | Partial | Partial | Partial |
| 3 | Partial | Pass | Pass | Partial | Partial | Pass | Partial |
| 4 | Partial | Pass | Pass | Fail | Fail | Partial | Partial |
| 5 | Partial | Pass | Pass | Partial | Partial | Pass | Partial |
| 6 | Partial | Pass | Pass | Partial | Partial | Pass | Partial |
| 7 | Partial | Pass | Pass | Fail | Fail | Partial | Partial |
| 8 | Partial | Pass | Pass | Fail | Fail | Partial | Partial |
| 9 | Partial | Pass | Pass | Fail | Partial | Partial | Partial |
| 10 | Partial | Pass | Pass | Pass | Partial | Pass | Partial |
| 11 | Partial | Pass | Pass | Fail | Partial | Partial | Fail |
| 12 | Partial | Pass | Pass | Partial | Partial | Partial | Not verifiable |
| 13 | Partial | Pass | Pass | Partial | Fail | Partial | Fail |

No stage passes all seven gates; no stage is wholly non-functional.

## Final answer

- Overall: **Partially functional**
- Technical support: **Partially supported**
- Economic viability: **Not verifiable** (source-only; no authorized probe; no entity-specific reference). No cash or receivable is minted by a product donation; a 3,200-cent-per-donation NAV book credit is source-verified and contradicts the advertised "no NAV credit".
- Findings: Critical 0 · High 3 (`FB-01`, `FB-02`, `FB-03`) · Medium 4 (`FB-04`, `FB-05`, `FB-06`, `FB-09`) · Low 2 (`FB-07`, `FB-08`).

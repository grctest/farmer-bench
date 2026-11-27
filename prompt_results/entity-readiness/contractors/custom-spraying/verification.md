# Verification — custom spray contractor audit

## Scope contract

- Audited **one** entity: the `spraying` custom-hire service.
- Read the non-test `lat.md/*.md` docs (excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md`, `CHANGELOG.md`, and the seven current-map docs. Treated `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` as the implementation map. Did **not** use `plans/` or `deferred/` for status.
- Source-first: findings were formed from `src/farmbench/**` before consulting prior audits; prior reports and CHANGELOG were used only as an implementation map and artefact labels.
- No `bun test`, no full check chain, no live provider. No dispatcher probe was authorized, so runtime behavior is **not re-probed**.
- Read-only with respect to source, tests, catalogs, configuration and `lat.md/`. No sibling folders were modified.

## Persona and evidence basis

| Field | Value |
|---|---|
| Persona | AI agent needing a custom-applied spray without a qualified owned rig |
| Seed | `1` (recorded; **not executed**) |
| Ruleset | `standard` |
| Opening scenario | FarmBench default opening farm |
| Horizon | 365 days / 1460 phase ticks |
| Runtime | **not re-probed** — no published `runtime-probed` claim |

## Evidence classes used

| Class | Used for |
|---|---|
| **source-verified** | All mechanics, formulas, gates, registry entries, call paths, persistence and arithmetic in stages 1–12 |
| **committed-artifact** | Absence of contractor usage in `docs/reference/scripted-year-baseline.json` (0 `contractor` occurrences); CHANGELOG/remediation map only |
| **historical** | Prior audit/remediation notes consulted only to preserve terminology and locate probes, never to assert current status |
| **runtime-probed** | None |

`lat search` could not run (no API key configured); `lat locate` and direct reads were used instead. `lat.md/crop-protection.md` and the symbols `hireContractorToolEntry` / `getContractorMarketToolEntry` do not exist (CS-11).

## Seven gates by stage

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Identity | Partial (schema CS-03) | Yes | Yes | Yes | Partial (CS-06/07) | n/a | Yes (source) |
| 2 Enabling | Partial | Yes | No (inverted) | No (CS-01) | Partial | Partial | No |
| 3 Capacity | Yes | Yes | Yes | Yes | Partial (CS-05) | n/a | Yes (source) |
| 4 Booking | Partial | Yes | Partial (CS-02) | Partial | Partial (CS-07) | Partial | No |
| 5 Pricing | Partial | Yes | Yes | Yes (CS-05 view) | Partial (CS-10) | Yes | Source only |
| 6 Gates | Yes | Yes | No for hired spray (CS-01) | No | No | Partial | No |
| 7 Cancellation | Partial | Yes | Yes | Yes | Partial | Yes | Partial |
| 8 Interactions | Partial | Yes | Partial | No (CS-01) | Partial | Partial | Source only |
| 9 Settlement | n/a | Yes | Partial (CS-02) | Yes | Partial | Partial (CS-04) | Source only |
| 10 Reputation | Yes | Yes | Partial (CS-04) | Partial | Partial | Yes | No |
| 11 Observation | Yes | Yes | Yes | Partial | No (CS-07) | Yes | Partial |
| 12 Profit | n/a | n/a | Not probed | Not probed | Not probed | Not probed | Not verifiable |

## Trace completeness

The chain `TOOL_REGISTRY → providerVisibleTools/exportToolSchemas → availableToolsForState → validateToolArgs/normalizeToolArgKeys → invokeTool → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants` was followed for every stage. Exact symbols and line numbers are in each stage document's evidence matrix and trace. Notable absence checks:

- `contractor` references in `registry-work-orders.ts`, `field-work.ts`, and `scheduler/`: **0** — no booked spray binding at the enabling step.
- `contractor` references in `src/farmbench/runner/`: **0** — no scripted/reference path exercises this service.
- `CONTRACTOR_UNAVAILABLE`/`ENABLING_TOOL_REQUIRED` in `observe-alerts.ts`: **0** — no alert mapping.
- Duplicate tool names: guarded at `registry.ts:431-439`; `hire_contractor` appears once (`machinery.ts:888`).

## Verdicts

- **Overall: Partially functional.** Market mechanics and settlement exist; the advertised enabling loop is inverted, ungated, and not schema-drivable.
- **Technical support: Partially supported**, blocked by CS-01 and CS-02.
- **Economic viability: Not verifiable.** No fixed-seed runtime probe; no committed contractor reference path; source only proves one locked-cost posting and one penalty posting.

## Final checklist

- [x] One overall verdict with separate technical/economic results
- [x] 12 stage documents, each with evidence matrix + full trace
- [x] Findings ranked C/H/M/L with exact file/symbol fixes and positive/negative regressions
- [x] All material claims labelled by evidence class
- [x] No source/test/catalog/config/lat.md modification
- [x] No sibling folder touched
- [x] `lat check` invoked (read-only, twice) but returned only `Check failed` with no diagnostics; the `lat` CLI is not on the shell PATH. No `lat.md/` files were changed, so any graph failure is pre-existing and out of scope under the audit's no-modification guardrail.

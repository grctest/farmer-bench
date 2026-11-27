# Verification record — grain_header_20ft

## Method (source-first)

1. Read all non-test `lat.md/*.md` (excluding `lat.md/tests/**`, `lat.md/.cache/**`), root `README.md` and `CHANGELOG.md`. Implementation map from `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used for status.

2. Formed findings from current `src/` first: catalog JSON → loader → `TOOL_REGISTRY`/`providerVisibleTools`/`exportToolSchemas`/`availableToolsForState` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants.

3. Searched for callers of every named helper; stale or absent symbols are recorded as findings. Duplicate registrations, schema parity, caller-controlled economics, units/integers, ID uniqueness, phase/horizon and tick persistence checked statically.

4. Prior `agent-readiness*/`, `code-quality*/`, sales and environmental folders were not consulted for status; committed artifacts are dated evidence only.


## Executed / not executed

| Check | Status |
|---|---|
| Direct reads of `src/` symbols and catalog JSON | Executed |
| Static caller/duplicate/schema/units/invariant searches | Executed |
| Source arithmetic (prices, lead time, horizons) | Executed (source-derived; not a runtime claim) |
| `bun test` / full `lat check` chain | **Not run** (explicitly out of scope) |
| `createRun` → `createSession` → `invokeTool` dispatcher probe | **Not authorized / not run** — all runtime outcomes `runtime: not re-probed` |
| Live model provider | **Not run** |
| `lat.md/`, source, tests, catalogs, config | **Not modified** |
| Sibling `entity-readiness/**` folders | **Not touched** |


## Evidence-class ledger

| Class | Used for |
|---|---|
| `source-verified` | All findings, symbol/line traces, caller/absence claims, gate verdicts. |
| `committed-artifact` | Catalog JSON values and `docs/reference/**` baselines; dated evidence, not proof of today's runtime. |
| `runtime-probed` | **None.** No tool path, sale, repair or season was executed. |
| `historical` | Prior audit IDs/probes only; not used to establish current status. |


## Gate application (7 gates)
Applied per section 3: Exposed, Reachable, Executed, Effective, Observable+recoverable, Settled+durable, Repeatable+economical. A helper, constant, state field or notice with no live caller was **not** counted as an implemented loop. No runtime success is claimed from source-only evidence.


## Verdict summary

- Overall **Partially functional**.
- Technical support: Partial — acquisition, crop scope, combine-only mount, priced settings/mismatch loss, wear/hazard/grounding, repair, storm/cold/flood damage, sale and invariants are live; remaining gaps are a constant setting window, weather-derived lodging and doc/anchor drift.
- Economic viability: **Not verifiable** from source-only; no fixed-seed dispatcher probe was run and no single-seed profitability is claimed.
- Findings: Critical 0, High 0, Medium 3, Low 2.


## Persona parameters recorded (no runtime evidence)
| Item | Value |
|---|---|
| Seed | None executed. Runtime **not re-probed** (no dispatcher probe authorized). Reference seeds in `docs/reference/` are committed artifacts only. |
| Ruleset | `standard` (default) per `engine/run-config.ts#parseRulesetId`; `realism_v1` noted where it changes a path. |
| Opening scenario | `standard` (`engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`). |
| Horizon | 365 days, 4 phases, 1460 ticks (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`). |
| Evidence labels | `source-verified` (current `src/`), `committed-artifact` (catalog / reference JSON), `historical` (prior audits, IDs only), `runtime-probed` (**none** in this audit). |

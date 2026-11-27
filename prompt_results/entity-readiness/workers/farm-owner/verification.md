# Verification — farm owner audit

## Method

1. Read the full prompt `plan-prompt/workers-01-farm-owner.md`.
2. Grounded with Lat (`lat search` returned no results — no embedding key configured); used `lat.md/` direct reads and `lat locate`-style lookup instead.
3. Read all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current map used: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used for current status.
4. SOURCE-FIRST: formed findings from current `src/` before consulting any prior audit folder. Prior text appears only as `historical`/`committed-artifact`, for IDs/context.
5. Traced `TOOL_REGISTRY` → visibility/export → state availability → validation/normalization → dispatcher → handler → engine mutation → scheduler/Night → observation/alerts → ledger/scoring → invariants, including live-caller searches for every owner helper named in §4.
6. Applied all seven gates to each §3 stage; wrote one stage document per stage.

## Not performed (explicit non-probes)

- No `bun test` and no full check chain. `lat check` was invoked once as a read-only post-task validation and returned "Check failed" with no diagnostics; this audit did not modify `lat.md/`, source, catalogs or config, and sibling agents were writing concurrently, so no graph fix was attempted (the prompt forbids modifying `lat.md/`).
- No dispatcher probe, CLI run, `createRun`/`createSession`/`invokeTool` execution, or live model provider. Runtime is therefore **not re-probed**; no runtime success is claimed anywhere.
- No fixed-seed 365-day reconciliation, no second-season/hired-crew comparison, no NAV re-measurement.
- No modification of source, tests, catalogs, config or `lat.md/`; no read/write of sibling folders under `entity-readiness/workers/`.

## Seed / ruleset / opening / horizon for cited evidence

- Opening: canonical `standard` from `engine/scenario.ts#buildStartingState` (wellbeing seam only; `labour === undefined`; no `ownerInjury`/`ownerLifecycle` seam) — source-verified.
- Ruleset: default `standard`; references to `realism_v1` are out of scope for this entity.
- Horizon: 365 days × 4 phases (`core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`); owner-lifecycle retirement eligibility at `yearIndex >= 20` is outside one run.
- Fixed seed: none used; committed reference artifacts cite seeds 1–3 but were not re-run.

## Evidence-class inventory

| Class | Used for |
|---|---|
| source-verified | All stage traces, all 7 findings, gate results, opening-state composition, helper caller searches |
| committed-artifact | `lat.md/` map sections (machinery-labor, scheduler, finance, community-welfare, etc.), `README.md`/`CHANGELOG.md` reference-profitability statements |
| runtime-probed | None |
| historical | Prior-audit and `plans/` descriptions encountered during reading; not used to establish current status |

## Gate summary

| Stage | Exposed | Reachable | Executed | Effective | Observable+recoverable | Settled+durable | Repeatable+economical | Verdict |
|---|---|---|---|---|---|---|---|---|
| 1 Identity | pass | pass | partial | partial | partial | pass | not probed | Partially functional |
| 2 Assignment | pass | pass | pass | partial | pass | pass | not probed | Partially functional |
| 3 Certification | pass | pass | pass | pass | pass | pass | not probed | Fully functional |
| 4 Capacity/fatigue | pass | pass | pass | partial | pass | pass | not probed | Partially functional |
| 5 Supervision/span | pass | pass | pass | pass | pass | fail (FO-01) | not probed | Partially functional |
| 6 Payroll/off-farm | pass | pass | pass | pass | pass | pass | not probed | Partially functional |
| 7 Injury/illness | pass | pass | pass | partial (illness) | pass | pass | not probed | Partially functional |
| 8 Autonomy | pass | pass | pass | pass | pass | pass | not probed | Fully functional |
| 9 Engine interactions | pass | pass | pass | pass | pass | pass | not probed | Fully functional |
| 10 Failure modes | pass | pass | pass | partial | pass | pass | not probed | Partially functional |
| 11 Observation | pass | pass | pass | pass | partial | pass | not probed | Partially functional |
| 12 Economics | pass | pass | pass | n/a | pass | pass | not verifiable | Not verifiable |

## Bottom line

- **Overall: Partially functional.**
- **Technical support: Partially functional** — injury/capacity/fatigue/supervision/unpriced-labour loops are live, but FO-01 is a state-corruption/harness-crash path, FO-02/03/04 are dead advertised capabilities, and FO-05 is a material observation gap.
- **Economic viability: Not verifiable** from a source-only audit without a dispatcher probe; the zero-wage and injured-owner off-farm block are source-verified structural facts, not a profitability result.
- Findings: Critical 1 (FO-01), High 3 (FO-02/03/04), Medium 1 (FO-05), Low 2 (FO-06/07).

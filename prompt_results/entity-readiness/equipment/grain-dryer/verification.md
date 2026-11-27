# Verification record — grain dryer audit

## Method and constraints

- Worked only inside `/workspace/farmer-bench`. Output confined to `entity-readiness/equipment/grain-dryer/`; no sibling audit folder was modified and no sibling folder was used to establish status.
- Prompt §1 read set: all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**` and `lat.md/.cache/**`), plus root `README.md` and `CHANGELOG.md`. `lat search`/`lat locate` returned no results, so `lat.md` was read directly as permitted by §2. Current-map files (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`) were treated as the implementation map; `plans/` and `deferred/` were not used for status.
- Source-first: every finding was derived from current `src/farmbench/**` before consulting prior audits. No prior `agent-readiness*/`, sales or environmental audit was used to establish current status.
- No `bun test`, no full `check` chain, no live model provider, and **no dispatcher probes** (not authorized). Runtime behavior is **not re-probed**; no runtime success is claimed anywhere.
- No source, test, catalog, config or `lat.md/` file was modified. Only the requested deliverables were written here.

## Persona parameters recorded

| Parameter | Value | Evidence use |
|---|---|---|
| Seed | 1 (selected) | No dispatcher probe executed; no seed-1 result asserted |
| Ruleset | `standard` (default) | Source predicates read under standard ruleset; DST-specific seams not assumed |
| Opening scenario | canonical (`CANONICAL_OPENING_ID`) | Starting fleet has no dryer asset; `STRUCTURES` has no dryer |
| Horizon | 365 days / four phases / 1,460 ticks | Source-derived phase/horizon reasoning only; `runTick` advances one phase |

## Evidence labels used

- **[source-verified]** — current `src/farmbench/**` symbol read directly; file:line cited in every stage doc.
- **[committed-artifact]** — prompt §1–5 intent, `lat.md/*.md`, `README.md`, `CHANGELOG.md`, published `docs/reference/scripted-year-baseline.json`; dated evidence, not proof of today's runtime.
- **[runtime-probed]** — none. No such claim appears in this audit.
- **not re-probed** — every runtime/dispatcher-dependent conclusion.

## Gates applied (§3)

All seven gates were applied to each of the 12 stages: Exposed, Reachable, Executed, Effective, Observable+recoverable, Settled+durable, Repeatable+economical. A helper, constant, state field or notice with no live caller was **not** counted as a loop. Specific unwired seams reported as such:

- `DryerState` (`drying.ts:23-26`) and the dryer fixed asset — no persisted state, no `STRUCTURES` entry (DRYER-001).
- `dryingFuelGalPerBuPerPoint` (`calibrated-livestock.ts:464-470`) — unused import at `machinery.ts:6` (DRYER-003).
- `commercialDryingFeeCents` (`drying.ts:792-817`) — no callers; live alternative via `elevatorDryingFeeCents` (DRYER-009).
- `withWetHoldingClockAtHarvest` (`drying.ts:642-648`) — no callers (DRYER-011).
- `dryerBatchHours` (`drying.ts:384-399`) and `storageValueCents` (`drying.ts:833-881`) — published helpers with no production handler caller.
- `applyStructureWeatherDamage`/`protectAssetsFromFlood`/`applyFloodAssetExposure` — live callers, but cannot reach a dryer (`infrastructure-assets.ts:343-460`) (DRYER-005).
- `repairStructureToolEntries` cited in prompt §4 — actual export `repairToolEntries` (`machinery-repair.ts:29`) (DRYER-014).

## Trace coverage

Each stage doc records: public tool/action + schema source, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols with file:line, and evidence class. Cross-cutting path verified:

`TOOL_REGISTRY` (`tools/registry.ts:380-429`) → `providerVisibleTools`/`exportToolSchemas` (`:520-522,586-644`) → `availableToolsForState` (`:498-517`) → `validateToolArgs` (`runner/tool-validation.ts`) / `normalizeToolArgKeys` (`tools/registry-types.ts`) → `invokeTool` (`runner/dispatcher.ts:798-867`, boundary validation `:1154-1179`, handler call `:1387`) → handler (`tools/registry/storage.ts:377-595`, `tools/registry/operations.ts:614-699`) → engine mutation (`engine/drying.ts`, `engine/automation-effects.ts:364-441`) → `runTick`/Night systems (`engine/tick.ts:26-43,80-106`; `engine/scheduler/index.ts:1331`) → `buildObservation` (`engine/observe.ts`, `engine/observe-views.ts`) → `postLedgerEntry`/`scoreFarmRun` (`engine/ledger.ts`, `engine/scoring.ts:190-201,511-604`) → `assertStateInvariants` (`engine/state/invariants.ts:795-975`).

Checked specifically: duplicate registrations (none; uniqueness asserted at `registry.ts:432-441`); schema parity (`manage_storage` fallback keys expose `availableHours`/`dryingTempC`/`fuelLitresPerBu` while handlers ignore some and honor others — DRYER-002/006); caller-controlled economics (DRYER-002/003/006); units and integers (`dryingCostCents` whole cents `drying.ts:51-64`, lot quantity rounding `storage.ts:429,546`); ID uniqueness and wet-clock pairing (`invariants.ts:380-420,807,892-902`); phase/horizon boundaries (`engine/clock.ts`, `engine/calendar.ts`, `dispatcher.ts:1195-1230`); idempotency (`dispatcher.ts:774-867`); and tick persistence (`runTick` invariant check `tick.ts:102-104`).

## Arithmetic spot-checks (source-derived, not runtime)

- `planDryerBatch` accepted bushels at default 10 h = `500 × 10 = 5,000 bu`; a 20,000 bu lot overflows 15,000 bu (`drying.ts:496-504`, `storage.ts:52`). Caller `availableHours` can raise this without bound (DRYER-002).
- `dryerBatchFuelGallons` at the hardcoded 0.02 gal/bu/point: 1,000 bu × 5 points = 100 gal (`drying.ts:412,420-439`) — but this result never debits inventory or posts propane (DRYER-003).
- `heatDamageShare` returns 0 at exactly 60 °C and positive only above (`drying.ts:775-778`); repeated no-op re-dry re-applies the haircut (`storage.ts:439-449`) (DRYER-006).
- Calibrated band midpoint `(0.018+0.022)/2 = 0.02` (`calibrated-livestock.ts:464-470`) numerically equals the hardcoded constant but is not consumed by any drying path; the catalog's 0.015–0.018 band conflicts (`catalog/data/grain-handling.json:46`).

## Deliverables

- `README.md` — index and bottom line.
- `stage-01-identity-catalog-acquisition.md` … `stage-12-profit-invariants-repeatability.md` — one document per §3 stage, each with evidence matrix, full trace, gate table and stage verdict.
- `findings-and-fixes.md` — 14 ranked findings (Critical 1, High 5, Medium 6, Low 2) with exact file/symbol fixes and positive/negative regression scenarios.
- `verification.md` — this record.

## Bottom line

Overall **Partially functional** (source-verified wiring, no runtime probe). Technical support **Partially functional**: the manual `dry_batch` loop, weather/quality gates, observation and controller asset are real, but the dryer is not a persisted fixed asset and several advertised settings are caller-controlled or unwired. Economic viability **Not verifiable**: no authorized fixed-seed run, no calibrated fuel burn, no dryer capital/resale, and caller-controlled economics prevent a dryer-specific profitability claim.

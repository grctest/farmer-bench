# Findings and fixes — file-size modularization (v2)

Severity-ranked, source-verified findings from a **read-only** audit. All fixes are **text proposals**; no source, test, config, `lat.md/`, README, generated file, or baseline was changed. Line counts and symbols are from the current tree (AST scan + `wc -l`), not copied from the earlier audit at `code-quality/file-size-modularization/`.

## Summary

| ID | Severity | Finding |
|---|---|---|
| F-01 | High | `engine/observe-views.ts` is 2,088 lines; 758-line `buildObservationContext` sits inside the 800-line function cap |
| F-02 | High | `tools/registry/finance.ts` is 2,019 lines; one 1,868-line tool array; prior partial splits left 20 tools in the hub |
| F-03 | High | `tools/registry/advanced-systems.ts` is 1,784 lines; 20 tool definitions in one array |
| F-04 | High | `runner/dispatcher.ts` is 1,648 lines and owns the published session/envelope API; naive move breaks barrels/manifest |
| F-05 | High | `engine/scheduler/index.ts` is 1,632 lines and **absent from the prior audit**; 497- and 374-line functions |
| F-06 | Medium | `tools/livestock/registry-livestock.ts` is 1,593 lines; four ~275–331-line handlers in the last monolith of a modular family |
| F-07 | Medium | `validity/calibration.ts` is 1,552 lines; 809-line band literal; 13 narrow wiki links + 3 baseline keys at risk |
| F-08 | Medium | `engine/weather.ts` is 1,535 lines and **absent from the prior audit**; 5 domains, 4 `@lat:` backlinks, 2 baseline keys |
| F-09 | Medium | `tools/registry-work-orders.ts` is 1,529 lines; its hub/leaf direction forbids extracting the two largest builders |
| F-10 | Medium | `catalog/source-register.ts` is 1,509 lines; 1,275-line data array with no dependencies |
| F-11 | Medium | `tools/registry/machinery.ts` is 1,508 lines and **absent from the prior audit**; 1,329-line array, `hire_contractor` ~543 lines |
| F-12 | Medium | `engine/crop-completion.ts` is 1,507 lines and **absent from the prior audit**; 602-line `applyHarvestCompletion` |
| F-13 | Medium | File-size ratchet hides all 12 oversized source files; no split has landed since the earlier audit |
| F-14 | Medium | Nine path-qualified unused-export keys sit in split targets; baseline itself has 21 stale entries |
| F-15 | Medium | `lat.md/` narrow links into `calibration.ts`/`weather.ts`/`work-orders.ts` would go stale after a move |
| F-16 | Low | Prompt's example files are not oversized; an implementer would split the wrong files |
| F-17 | Low | 28 near-ceiling files (1,300–1,500) are ratchet tripwires if extracted code lands in them |
| F-18 | Info | Static gates pass on the unchanged tree; `file-size`, `api:barrels`, `reference:check`, full `check`, tests and `lat check` are environment-blocked |

**Critical: none.** There is no behavior, determinism, or public-API defect in the current tree; the debt is reviewability and gate-masked size.

---

## In-scope findings

### F-01 — High — `engine/observe-views.ts` (2,088 lines)

- **Evidence:** AST scan shows 80 import declarations (`:1-200`), `buildSalesObservationSlices` (`:310-828`, 519 lines), `buildObservationContext` (`:909-1666`, **758 lines**), `buildObservationTail` (`:1668-2088`, 421 lines). `scripts/check-function-length.ts:5` caps a function at 800 lines with no exceptions, so folding the sales helper into the context function would break `function-size`. Consumed at `engine/observe.ts:1053-1072`.
- **Effect:** largest engine file; two unrelated phases in one module; one near-cap function.
- **Before:** `observe-views.ts` declares constants, sales helpers, context and tail together.
- **After (proposed):** `observe-views-constants.ts`, `observe-views-sales.ts`, `observe-views-context.ts`, `observe-views-tail.ts`; hub `observe-views.ts` re-exports all four. Tail imports the sales leaf and `import type`s the context result (no runtime cycle). See step 3 §3.1.

### F-02 — High — `tools/registry/finance.ts` (2,019 lines)

- **Evidence:** `financeToolEntries` (`:152-2019`) is a single 1,868-line array of 20 tools (`borrow_operating_line` 156 … `record_ancillary_income` 1625). Three sibling leaves are already imported at `:100-102` (`finance-credit.ts`, `finance-filings.ts`, `finance-tax.ts`) — a partial split that left the hub as the monolith. `tools/registry.ts:35,146` and `lat.md/tool-domains.md:11` depend on the hub name.
- **Note vs prior audit:** prior counted 2,077 lines / 23 tools, including `pay_estimated_tax` and `file_tax_return`; those now live in leaves. Current count is 20 tools. Do not re-add them.
- **After (proposed):** six leaves by domain (lending, upkeep, outlook, programs, co-op, income) exporting `readonly OrderedToolDefinition[]`; hub keeps `@lat:` at `:149-150`, the three existing spreads at `:100-102`, and spreads sub-arrays in original order. `order` values unchanged. Step 3 §3.2.

### F-03 — High — `tools/registry/advanced-systems.ts` (1,784 lines)

- **Evidence:** 20 private tool constants (`:84-1759`) aggregated at `:1763-1784`; an existing `advanced-systems-negotiation.ts` is imported at `:70`. `tools/registry.ts:184-186` filters `get_delegation_status` from the assembled array.
- **After (proposed):** fold negotiation tools into the existing negotiation leaf; add `-options`, `-forward`, `-ecosystem`, `-readouts` leaves; hub keeps `advancedSystemsToolEntries` and the `@lat:` at `:1761`. Preserve the filter verbatim. Step 3 §3.3.

### F-04 — High — `runner/dispatcher.ts` (1,648 lines)

- **Evidence:** published types/envelope (`:221-352`), lifecycle (`:355-578`), `invokeToolCore` (`:881-1528`, 648 lines), `invokeBatch` (`:1557-1648`). `public/ops-runner.ts:51-63` re-exports nine names; `lat.md/{tools,architecture,public-api,navigation}.md` link them by name; `api-manifest.json` has 1,007 exports.
- **Before:** all session/envelope/invocation code in `dispatcher.ts`.
- **After (proposed):** `dispatcher-types.ts` → `dispatcher-envelope.ts` → `dispatcher-session.ts` → `dispatcher-invoke.ts` in that dependency order; hub re-exports all and keeps `@lat:` at `:241,795-796`. `chargeSessionRound` (baseline `:209`) must stay reachable at the old path (F-14). No `public/` edit. Step 3 §3.4.

### F-05 — High — `engine/scheduler/index.ts` (1,632 lines) — missed by prior audit

- **Evidence:** `runScheduler` (`:343-839`, 497 lines), `resumeWeatherPausedOrders` (`:897-1107`, 211), `createSchedulerSystem` (`:1259-1632`, 374), plus qualification helpers (`:137-333`). `scheduler/README.md:7` defines `index.ts` as the coordinator; `lat.md/agent-readiness.md:109` links `#runScheduler`. Baseline keys `:140-141` (`isHaulOperation`, `slipForOperator`).
- **After (proposed):** extract `scheduler/qualification.ts`, `scheduler/resume-policy.ts`, `scheduler/cost-posting.ts`; keep `runScheduler` and `createSchedulerSystem` in the hub. Step 3 §3.5.

### F-06 — Medium — `tools/livestock/registry-livestock.ts` (1,593 lines)

- **Evidence:** `feedLivestock` (`:289-563`, 275), `collectLivestock` (`:566-896`, 331), `waterLivestock` (`:899-1207`, 309), `sellLivestock` (`:1255-1574`, 320); shared product-unit helpers (`:215-286`); `CULL_CLASS_DISCOUNT` (`:1247`) used by sell at `:1297-1298`; `DEADSTOCK_REJECTION_CODE` (`:91-95`) read at `:1399,1432`; four re-export groups at `:1585-1593`.
- **After (proposed):** five leaves (`collect-helpers`, `feed`, `collect`, `water`, `sell`); hub keeps `manageLivestock`, `@lat:` `:97`, handler table and re-export groups. Resolve `DEADSTOCK_REJECTION_CODE` via a code-only leaf + hub re-export to avoid a cycle. Step 3 §3.6.

### F-07 — Medium — `validity/calibration.ts` (1,552 lines)

- **Evidence:** `CALIBRATION_BANDS` (`:309-1117`, **809 lines**) with `...LATE_CALIBRATION_BANDS` spread; `calibration-bands-late.ts:1-10` already documents an earlier partial split. Revenue sweep `:25-203`, band ops `:1120-1289`, deviations `:1295-1445`, evidence `:1491-1552`. 13 narrow `lat.md/validity.md:23,25` links; 3 unused-export keys (`:225-227`).
- **After (proposed):** six leaves as in step 3 §3.7; keep `CalibrationBand` re-exported for `calibration-bands-late.ts:6` and the `LATE_CALIBRATION_BANDS` spread position; retarget the 13 links.

### F-08 — Medium — `engine/weather.ts` (1,535 lines) — missed by prior audit

- **Evidence:** daily/wet chain (`:56-404`), forecast (`:413-581`), field/climate (`:584-1072`), hazards (`:1067-1271`), intervals/climate state (`:1279-1502`), solar anchor (`:1505-1526`); four `@lat:` backlinks at `:54,130,610,710`; `lat.md/weather.md:11,17,23,29` has ~12 narrow links; baseline keys `:199-200`.
- **After (proposed):** five leaves as in step 3 §3.8; each `@lat:` moves with its symbol.

### F-09 — Medium — `tools/registry-work-orders.ts` (1,529 lines)

- **Evidence:** `createFertilizerWorkOrder` (464 lines), `createSprayWorkOrder` (314), irrigation pair (198); hub-owned `createZonedTerminateWorkOrder` (`:83-164`) and `createOperationWorkOrder` (`:183-419`) documented at `:69-70` and `lat.md/tool-plumbing.md:35` as unextractable (import direction). `withActivationView` imported at `:72`.
- **After (proposed):** three leaves only; leave both hub builders and the two `@lat:` (`:177-178`) intact. Step 3 §3.9.

### F-10 — Medium — `catalog/source-register.ts` (1,509 lines)

- **Evidence:** `SOURCE_REGISTER` (`:40-1314`, 1,275 lines), `REQUIRED_SOURCE_CONSTANT_IDS` (`:1321-1409`), five validators (`:1412-1509`), one import, no behavior in the data array. Consumer: `validity/calibration.ts:4-9`.
- **After (proposed):** types leaf, 3–4 data leaves grouped by `owner`, required-IDs leaf; hub spreads arrays in original order and keeps validators + `@lat:` `:34`. Verify assembled-array canonical hash. Step 3 §3.10.

### F-11 — Medium — `tools/registry/machinery.ts` (1,508 lines) — missed by prior audit

- **Evidence:** `machineryToolEntries` (`:180-1508`, 1,329 lines) with only 8 tools; `hire_contractor` (`:888`–~`:1430`, ~543 lines) dominates; 4 sibling leaves imported at `:70-77`. `tools/registry.ts:59,166` consumes the hub name.
- **After (proposed):** acquisition/maintenance/contractor leaves; hub keeps spreads in order and `@lat:` `:177-178`. Step 3 §3.11.

### F-12 — Medium — `engine/crop-completion.ts` (1,507 lines) — missed by prior audit

- **Evidence:** `applyHarvestCompletion` (`:740-1341`, 602 lines), `applyPlantCompletion` (`:435-737`, 303), establishment helpers (`:114-423`), dispatcher (`:1344-1445`) with `@lat:` at `:1343`. Linked by `lat.md/crops.md:17` and `lat.md/agent-readiness.md:107`.
- **After (proposed):** `crop-establishment.ts`, `crop-plant-completion.ts`, `crop-harvest-completion.ts`; hub keeps dispatcher + `@lat:`. Step 3 §3.12.

### F-13 — Medium — ratchet masks the debt

- **Evidence:** `scripts/file-size-baseline.json` lists all 12 oversized source files at their exact current counts; `scripts/check-file-length.ts:54-87` fails only on new/grown files. Independent count: 12/12 match. No split has landed (the earlier audit's counts have drifted by +159, −58, +78 on three files).
- **Proposed fix (process, not code):** after each batch, run `bun run file-size --update` once to shrink the baseline; keep `MAX_LINES = 1_500`; treat the 29-file watchlist (F-17) as stop conditions.

### F-14 — Medium — unused-export baseline keys are path-qualified

- **Evidence:** `scripts/check-unused-exports.ts:55-61,77-81` keys `${path}:${name}`. Nine keys in split targets: scheduler `isHaulOperation`, `slipForOperator`; weather `amesSolarAnchorGapForRun`, `wetStateForDay`; dispatcher `chargeSessionRound`; calibration `bandSource`, `calibrateCatalogRevenue`, `summarizeCalibration`. The gate currently prints `Checked 228 accepted unused exports (21 removed; run --update)` — baseline has 249 entries, 21 stale.
- **Proposed fix:** re-export each moved name from the original hub path; refresh the 21 stale entries in a deliberate, documented `--update` commit. Do not delete exports that `lat.md` links.

### F-15 — Medium — `lat.md` links would go stale

- **Evidence:** 13 links at `lat.md/validity.md:23,25` name `validity/calibration.ts#…`; ~12 at `lat.md/weather.md:11,17,23,29` name `engine/weather.ts#…`; `lat.md/tool-domains.md:29` / `compliance-trade.md:65` name `registry-work-orders.ts#createSprayWorkOrder`. Hub-array links (finance/advanced/machinery/livestock/source-register) need no change because the hub names stay.
- **Proposed fix:** retarget only links whose definition moves, per step 4 §4.3; preserve ≤250-char leading paragraphs; verify with a working `lat check`.

### F-16 — Low — prompt examples do not match the inventory

- **Evidence:** `code-quality-prompts/07-file-size-modularization.md:37-39` names `engine/programs.ts` (1,308), `engine/worker-performance.ts` (<1,300), `engine/observe.ts` (1,500). None exceeds 1,500; the real engine target is `observe-views.ts` (2,088).
- **Proposed fix:** use step 1 §1.2 as the work list. No change to the prompt file (outside permitted scope).

### F-17 — Low — near-ceiling files are ratchet tripwires

- **Evidence:** 28 source files at 1,300–1,500 lines; leaders `observe.ts` 1,500, `markets-specialty.ts` 1,497, `observe-alerts.ts` 1,496, `registry-livestock-husbandry.ts` 1,495, `labor.ts` 1,494, `results.ts` 1,491.
- **Proposed fix:** route extracted primitives only to new dependency-free leaves or the established leaves in `lat.md/design-decisions.md:59`.

---

## Out-of-scope blockers (environment / not repository defects)

### F-18 — Info — validation blockers on this sandbox

- `bun run file-size` fails: git reports "dubious ownership"; with a temporary `GIT_CONFIG_GLOBAL` it then hits EIO while reading `.git/config`, and later EIO on many audit-output directories. No config was written to the repo.
- `bun run api:barrels`, `reference:check`, `check`, `golden`, `bun test` fail intermittently with EIO reading scripts/packages (e.g. `EIO reading ".../scripts/check-reference-year.ts"`, `Cannot find package 'ajv'`). Five static gates pass against a faithful read-only copy in `/tmp`.
- `lat check` (tool) returns `Check failed` with no diagnostics; no `lat` CLI is installed.
- `docs/reference/*.json` (11 generated files, 1,501–2,240 lines) are baselined but out of scope per prompt §5.
- No live model provider was invoked; all probes were read-only and deterministic (`--seed 1` where relevant).

## Cross-check against the earlier audit

Consulted only as a light cross-check. Confirmed: the same ratchet mechanism, the same work-order import-direction constraint, and the same calibration partial split. Divergences found by fresh analysis: four additional over-ceiling files (F-05, F-08, F-11, F-12), stale counts on three files (F-13), 20 (not 23) finance tools (F-02), 1,007 (not 1,000) API exports, nine (not four) path-qualified unused-export keys (F-14), and a 21-entry stale unused-export baseline (F-14).

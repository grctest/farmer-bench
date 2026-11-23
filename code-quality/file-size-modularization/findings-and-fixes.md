# Findings and fixes — file size & modularization

Severity-ranked, source-verified findings from a **read-only** modularity audit of FarmBench.
Every oversized file was opened in source, its top-level exports and private helpers mapped,
and its callers traced across `src/`, `lat.md/`, the size/unused-export baselines and the API
barrels. **All fixes below are proposals only — no repository file was changed.** The
behavior baseline is recorded in [step-6-validation.md](step-6-validation.md); the exact
file/symbol split boundaries are in [step-3-planned-split-map.md](step-3-planned-split-map.md).

## Summary table

| ID | Severity | Finding | Step |
|---|---|---|---|
| F-01 | **High** | `tools/registry/finance.ts` is 2,077 lines: 23 finance tools in one `OrderedToolDefinition[]`, the largest over-ceiling source file. | 1, 2, 3 |
| F-02 | **High** | `engine/observe-views.ts` is 1,929 lines and concentrates 78 imports plus two near-cap functions; a split must separate functions, not just move them. | 1, 2, 3 |
| F-03 | **High** | `runner/dispatcher.ts` is 1,570 lines and owns the entire published session/envelope/invocation surface; a naive move breaks `public/ops-runner.ts` and the API manifest. | 1, 3, 5 |
| F-04 | **High** | `tools/registry-work-orders.ts` is 1,547 lines, but its hub/leaf import direction forbids extracting its two central builders. | 2, 3 |
| F-05 | Medium-High | `tools/registry/advanced-systems.ts` is 1,795 lines: 20 independent tool definitions aggregated in one array. | 1, 3 |
| F-06 | Medium-High | `tools/livestock/registry-livestock.ts` is 1,593 lines: four ~280–330-line action handlers plus shared product-unit helpers in one file. | 2, 3 |
| F-07 | Medium-High | `validity/calibration.ts` is 1,552 lines, dominated by an 809-line `CALIBRATION_BANDS` data literal; an existing leaf split shows the safe pattern. | 2, 3 |
| F-08 | Medium-High | `catalog/source-register.ts` is 1,509 lines, of which ~1,275 lines are one `SOURCE_REGISTER` data array with no imports. | 1, 3 |
| F-09 | Medium | All eight over-ceiling files are accepted in the file-size ratchet, so CI stays green while modularity debt accumulates. | 1, 5 |
| F-10 | Medium | Four baselined unused exports live in the files to be split; moving them creates new `path:symbol` gate violations. | 3, 5 |
| F-11 | Medium | Thirteen narrow `lat.md/validity.md` wiki links name `calibration.ts` symbols that would move; the split must retarget them. | 4 |
| F-12 | Low | The prompt's example oversized engine files are not actually over the ceiling; the real engine target is `observe-views.ts`. | 1 |
| F-13 | Low | Fifteen near-ceiling files (1,400–1,498 lines) can become ratchet violations if a split pushes code into them. | 1, 5 |
| F-14 | Info (verified working) | Six structural gates, golden, reference-year and API-manifest checks pass on the unchanged tree; `lat check` is an environment blocker. | 5, 6 |

---

## F-01 — High — `finance.ts` is 2,077 lines of one tool group

- **Evidence:** `src/farmbench/tools/registry/finance.ts:138-2077` is a single exported
  `financeToolEntries` array holding 23 tool entries: `borrow_operating_line` (`:142`),
  `repay_operating_line` (`:169`), `request_emergency_micro` (`:196`), `refinance_loan`
  (`:278`), `pay_estimated_tax` (`:377`), `file_tax_return` (`:435`), `defer_upkeep` (`:559`),
  `get_upkeep` (`:680`), `complete_upkeep` (`:733`), `get_upcoming_obligations` (`:825`),
  `project_cash_flow` (`:879`), `get_credit_status` (`:940`), `get_lender_status` (`:969`),
  `get_fsa_payment` (`:1103`), `file_acreage_report` (`:1170`), `get_coop_equity` (`:1263`),
  `join_coop` (`:1302`), `coop_capital_call` (`:1372`), `schedule_coop_capital_call` (`:1460`),
  `record_coop_failure` (`:1565`), `leave_coop` (`:1602`), `post_custom_offer` (`:1664`) and
  `record_ancillary_income` (`:1717`). It already spreads two sibling groups at `:273-274`.
  `tools/registry.ts:35,144` is the sole consumer; `lat.md/tool-catalog.md:23` and
  `lat.md/tool-domains.md:11` link `#financeToolEntries`.
- **Effect:** the file is 38% over the gate, and a reader must scroll across unrelated money
  domains (lending vs. taxes vs. cooperative) to locate one tool rule; the per-group pattern
  used everywhere else in `tools/registry/` is violated here.
- **Fix:** extract six leaves — `finance-lending.ts`, `finance-taxes.ts`, `finance-upkeep.ts`,
  `finance-outlook.ts` (with `upcomingNamedDeadlines`, `:100-133`), `finance-coop.ts`,
  `finance-income.ts` (with `OWNER_ANCILLARY_HOURS_AVAILABLE`, `:97-98`) — each exporting a
  `readonly OrderedToolDefinition[]`. Keep `financeToolEntries`, both `@lat` backlinks
  (`:135-136`) and the `...financeCreditToolEntries`/`...financeFilingsToolEntries` spreads at
  their exact position (`:273-274`) in the hub. Keep every `order` value and entry order so
  `TOOL_REGISTRY` and `reference:check` remain identical. No barrel edit.

## F-02 — High — `observe-views.ts` is 1,929 lines with two near-cap functions

- **Evidence:** `src/farmbench/engine/observe-views.ts` has 78 imports (`:1-186`), a bounded
  sales-slice leaf (constants `:188-213`, `SalesSliceDraft` `:216-218`, `boundSalesSlices`
  `:221-231`, `buildSalesObservationSlices` `:238-756`), a freeze helper (`:759-789`),
  `buildObservationContext` (`:791-1537`, ~747 lines) and `buildObservationTail`
  (`:1539-1929`, ~391 lines). The sales helper is called only at `:1816` (tail); the freeze
  helper only at `:950` (context); the two public functions are joined at `:1542` by a
  `ReturnType<typeof buildObservationContext>` parameter and consumed at
  `engine/observe.ts:1053-1061, 1071-1072`. Three exported constants (`:3, 6, 8`) are imported
  by `observe.ts:1059-1061`.
- **Effect:** this is the largest engine file, and it contains a function close to the 800-line
  no-exception cap (`scripts/check-function-length.ts:5-6`): folding the
  sales helper into `buildObservationContext` would immediately fail `function-size`. Any
  split must decompose by phase, not by arbitrary line cuts.
- **Fix:** create `observe-views-constants.ts` (the three constants), `observe-views-sales.ts`
  (`:188-756`), `observe-views-context.ts` (`:759-1537`) and `observe-views-tail.ts`
  (`:1538-1929`); have tail import the sales helper and `import type` the context return type.
  Keep `observe-views.ts` as a re-export hub so `observe.ts` is untouched. New engine leaves
  are imported by the non-barrel hub, satisfying `scripts/check-orphan-modules.ts:40-54`, and
  keep engine-only imports, satisfying `scripts/check-architecture.ts:21-43`.

## F-03 — High — `dispatcher.ts` concentrates the published tool-session API

- **Evidence:** `src/farmbench/runner/dispatcher.ts:218-1570` defines every session type
  (`SessionPersistence` `:218`, `SessionOptions` `:227`, `ToolSession` `:240`, `BatchCall`
  `:1472`), the envelope contract (`ToolEnvelopeBase` `:295`, `ToolFailureData` `:319`,
  `ToolEnvelope` `:339`, guards `:346,353`), session lifecycle (`createSession` `:360`,
  `chargeSessionRound` `:465`, `sessionState` `:500`, `sessionOperatorTelemetry` `:524`),
  invocation (`invokeTool` `:803`, `invokeToolCore` `:881`, `invokeBatch` `:1479`) and 20
  private helpers (`:132-798`). `public/ops-runner.ts:51-63` re-exports nine of these;
  `lat.md/public-api.md:17`, `lat.md/tools.md:17`, `lat.md/simulation.md:11`,
  `lat.md/architecture.md:13` and `lat.md/navigation.md:17` link them by name;
  `api-manifest.json` pins 1,000 exports.
- **Effect:** moving a symbol out of `dispatcher.ts` without a hub re-export breaks the
  operator-facing barrel and the generated API manifest, and the many mutually dependent
  helpers make a naive four-way cut cycle-prone.
- **Fix:** add a dependency-free `dispatcher-types.ts` leaf, then `dispatcher-envelope.ts`,
  `-session.ts` and `-invoke.ts` in that dependency order, and turn `dispatcher.ts` into the
  re-export hub retaining the `// @lat` backlinks at `:238, 800-801`. Keep `invokeToolInternal`
  (called at `:811`) with `invokeTool`. Treat `chargeSessionRound`
  (`scripts/unused-exports-baseline.json:209`) as a baseline hazard — see F-10. Validate with
  `api:check` + `reference:check` + golden; no `public/` edit should be necessary.

## F-04 — High — the work-order hub/leaf direction forbids part of the split

- **Evidence:** `src/farmbench/tools/registry-work-orders.ts:69-70` documents that
  `createZonedTerminateWorkOrder` (`:71-152`) is hub-owned "to avoid a hub/leaf import cycle;
  the split leaf imports the hub primitives". `lat.md/tool-plumbing.md:35` repeats that the
  hub "owns the zoned-terminate builder so the hub/split import stays one-directional".
  `createOperationWorkOrder` (`:172-384`) is imported by five leaves:
  `registry-work-order-planting.ts:59`, `-harvest.ts:25`, `-lime.ts:14`, `-forage.ts:24`,
  `tools/registry/scheduler.ts:69`, and `tools/registry/logistics.ts:71`.
- **Effect:** extracting the terminate or shared-operation builder would invert the import
  direction and fail `bun run cycles`; this is the one file where the largest responsibility
  (operation creation) is intentionally **not** extractable.
- **Fix:** extract only `createFertilizerWorkOrder` (`:385-886`), `sprayLegalContext` +
  `createSprayWorkOrder` (`:862-1202`) and the irrigation/winterisation pair (`:1203-1404`)
  into `registry-work-order-fertilizer.ts`, `-spray.ts`, `-irrigation.ts`. Keep `ZoneLike`
  (`:63-67`), both terminate builders, `createOperationWorkOrder`, `withActivationView`
  (`:1441-1457`), `maybeActivateCropWorkOrder` (`:1465-1547`), the two `@lat` backlinks
  (`:166-167`) and the re-exports (`:168-169`) in the hub so `lat.md/tool-domains.md:29` and
  `lat.md/compliance-trade.md:65` keep resolving.

## F-05 — Medium-High — `advanced-systems.ts` is 1,795 lines of 20 independent tools

- **Evidence:** `src/farmbench/tools/registry/advanced-systems.ts:80-1770` defines 20 private
  `OrderedToolDefinition` constants, aggregated at `:1774-1795`. The groups are visible in
  the tool names: negotiation (`:83, 262, 365, 453`), options (`:109, 581, 763`), forward
  contracts (`:898, 1045, 1185`), ecosystem markets (`:176, 1284, 1413, 1483`), supply shocks
  (`:213`) and info read-outs (`:1566, 1667, 1681, 1714, 1737`). Two shared constants sit at
  `:68-69` and `:71-78`. `tools/registry.ts:18, 182-184` imports the array and filters out
  `get_delegation_status`.
- **Effect:** as with finance, each tool rule is buried in an unrelated group; the file is
  ~20% over the gate and is the third-largest source file.
- **Fix:** extract five leaves (negotiation/options/contracts/ecosystem/read-outs, exact
  symbols in [step 3 §3.3](step-3-planned-split-map.md)) and keep `advancedSystemsToolEntries`
  plus the `@lat` backlink at `:1772` in the hub, spreading the five arrays in the current
  order. Preserve the `registry.ts:182-184` filter verbatim and avoid the existing filename
  `advanced-systems-negotiation.ts` (`:66`).

## F-06 — Medium-High — `registry-livestock.ts` holds four large action handlers

- **Evidence:** `src/farmbench/tools/livestock/registry-livestock.ts` dispatches from
  `manageLivestock` (`:99-202`) through `LIVESTOCK_ACTION_HANDLERS` (`:1576-1583`) to
  `feedLivestock` (`:289-565`), `collectLivestock` (`:566-898`), `waterLivestock` (`:899-1212`)
  and `sellLivestock` (`:1255-1574`). Shared product-unit helpers occupy `:204-278`;
  `cullQuoteForHerd` (`:1213-1246`) and `CULL_CLASS_DISCOUNT` (`:1247-1254`) belong to sell.
  `DEADSTOCK_REJECTION_CODE` (`:91-95`) is read at `:1399, 1432` (inside sell). Four re-export
  groups at `:1585-1593` are consumed by `livestock.ts:20,48`, `foundation.ts:699` and
  `advanced-systems.ts:63`. `lat.md/tool-plumbing.md:11,53` links `manageLivestock`.
- **Effect:** the four handler bodies are the same domain split already applied to
  husbandry/follow-ups/parasites/depth/sales, so this file is the last monolith in a mostly
  modular tool family; the shared helpers currently force collect and sell readers through
  unrelated code.
- **Fix:** extract `registry-livestock-collect-helpers.ts`, `-feed.ts`, `-collect.ts`,
  `-water.ts`, `-sell.ts` as mapped in [step 3 §3.4](step-3-planned-split-map.md). Keep
  `manageLivestock`, its `@lat` backlink (`:97`), the handler table and all four re-export
  groups in the hub. Resolve the `DEADSTOCK_REJECTION_CODE` dependency without a cycle
  (shared leaf plus hub re-export, or an imported symbol from a code-only leaf).

## F-07 — Medium-High — `calibration.ts` is dominated by its band data

- **Evidence:** `src/farmbench/validity/calibration.ts:309-1117` is a single
  `CALIBRATION_BANDS` literal (~809 lines, 66 domain-tagged rows), with
  `...LATE_CALIBRATION_BANDS` spread at `:732`. That leaf already exists:
  `src/farmbench/validity/calibration-bands-late.ts:1-10` says it was split from
  `calibration.ts` for the earlier 1,250-line gate and imports `CalibrationBand` as a type
  from the hub at `:6`. The file also re-exports `calibration-coverage.ts` at `:14-22`, and
  holds `CALIBRATION_DEVIATION_REVIEWS` (`:1372-1445`).
- **Effect:** the data dwarfs the ~300 lines of behavior, and the existing split was never
  completed — the hub stayed at 1,552 lines. A reader looking for a band rule scrolls through
  hundreds of unrelated rows.
- **Fix:** finish the established pattern: `calibration-bands-core.ts` (taxonomy
  `:206-308` + rows `:309-731`), `calibration-revenue.ts` (`:24-135`), `calibration-sweep.ts`
  (`:136-205`), `calibration-band-ops.ts` (`:1120-1289, 1544`), `calibration-deviations.ts`
  (`:1291-1348, 1350-1445`) and `calibration-evidence.ts` (`:1491-1542`). Keep
  `...LATE_CALIBRATION_BANDS` at its current position, re-export `CalibrationBand` for
  `calibration-bands-late.ts:6`, and retarget the 12 `lat.md/validity.md` links (F-11).

## F-08 — Medium-High — `source-register.ts` is mostly a data array

- **Evidence:** `src/farmbench/catalog/source-register.ts:40-1314` is a 1,275-line
  `SOURCE_REGISTER` array of `SourceRecord` rows; `REQUIRED_SOURCE_CONSTANT_IDS` (`:1321-1409`)
  is another 89-line list; the top-level types are `:3-32` and the only behavior is five
  generic functions (`:1412-1509`) that take `records` as a parameter. The file has **no
  imports**, and the only production consumer of `SOURCE_REGISTER` is
  `validity/calibration.ts:6,9` (`:1136`, `:1545`).
- **Effect:** the file is a leaf in the dependency graph but a monolith for review: adding
  one provenance row means touching a 1,500-line file, and `REQUIRED_SOURCE_CONSTANT_IDS`
  must be kept in lockstep with the rows by hand.
- **Fix:** add `source-register-types.ts` and four `source-register-data-*.ts` leaf files
  grouped by `owner`, plus `source-register-required.ts`; keep `SOURCE_REGISTER` assembled in
  the hub by spreading the four arrays in the original order and keep the five validators and
  the `@lat` backlink (`:34`) in the hub. `lat.md/catalog-domains.md:17` and
  `calibration.ts:6,9` need no change. Verify row order with a canonical hash of the
  assembled array and re-run `catalog` + `reference:check`.

## F-09 — Medium — the file-size ratchet hides the debt

- **Evidence:** `scripts/check-file-length.ts:54-87` fails only on *new* oversized files or
  baselined files that grew; `scripts/file-size-baseline.json` accepts all eight source files
  by exact line count. Current run: `Checked 6234 files … (11 baselined oversized files)`,
  exit 0.
- **Effect:** CI is green today despite eight files over 1,500 lines (max 2,077), so there is
  no automated pressure to finish a split; conversely, a careless split that creates a new
  sub-1,500 file but pushes another near-ceiling file over the cap would fail.
- **Fix:** no gate change is proposed (relaxing the cap would weaken the project's stated
  review invariant). Instead, after each proposed split run `bun run file-size --update` once
  to commit the smaller baseline, and treat the watchlist in
  [step 1](step-1-inventory.md) (1,400–1,498-line files) as stop conditions when deciding
  where extracted code lands.

## F-10 — Medium — unused-export baseline keys are path-qualified

- **Evidence:** `scripts/check-unused-exports.ts:55-61` builds `${path}:${name}`, and `:77-81`
  fails on any key not in `scripts/unused-exports-baseline.json`. Four keys under study are
  `runner/dispatcher.ts:chargeSessionRound` (baseline `:209`),
  `validity/calibration.ts:bandSource` (`:225`), `:calibrateCatalogRevenue` (`:226`) and
  `:summarizeCalibration` (`:227`). Current run prints `Checked 244 accepted unused exports
  (5 removed; run --update)`.
- **Effect:** moving any of these definitions into a new leaf leaves them unreferenced at a
  new path, producing a *new* unused export and failing `bun run unused-exports` even though
  behavior is unchanged.
- **Fix:** keep each name reachable from its original hub path with `export { name } from
  './leaf.ts'` (the checker's token scan then sees the name in another file), or deliberately
  commit `bun run unused-exports --update` in the same change. Do not delete these exports —
  `lat.md/validity.md:23` still links `calibrateCatalogRevenue` and `bandSource`.

## F-11 — Medium — `lat.md` narrow links into `calibration.ts` would go stale

- **Evidence:** `lat.md/validity.md:23,25` contains 13 narrow links into
  `src/farmbench/validity/calibration.ts`: `#runCalibrationSweep`, `#REVENUE_GUARDRAIL`,
  `#evaluateCalibrationBand`, `#assertCalibrationBand`, `#B2_CALIBRATION_DOMAINS`,
  `#D2_CALIBRATION_DOMAINS`, `#calibrationEvidence`, `#calibrateCatalogRevenue`,
  `#evaluateCalibrationBands`, `#CALIBRATION_BANDS`, `#calibrationAcceptanceGate`,
  `#CALIBRATION_DEVIATION_REVIEWS`, `#deviationReviewFor`. Additional hub links are listed in
  [step 4 §4.3](step-4-apply-and-reexport.md). `lat.md/engine-support.md:41` links a *different*
  `engine/calibration.ts` and must not be touched.
- **Effect:** if a symbol is moved to `calibration-bands-core.ts` or `calibration-deviations.ts`
  and the hub only re-exports it, a strict `lat` symbol validator may no longer find the
  definition at the linked path, leaving dangling navigation.
- **Fix:** retarget each moved definition's link to its new leaf, keep `#CALIBRATION_BANDS`
  on the hub, and verify with `lat check` (currently blocked — F-14). Preserve each section's
  leading paragraph and `[[src/…#symbol]]` specificity per `lat.md/` syntax rules.

## F-12 — Low — prompt examples do not match the inventory

- **Evidence:** `code-quality-prompts/07-file-size-modularization.md:37-39` names
  `engine/programs.ts`, `engine/worker-performance.ts` and `engine/observe.ts` as example
  large domain files. Measured counts are 1,177, 316 and 1,353 lines; none exceeds 1,500.
  The actual over-ceiling engine file is `engine/observe-views.ts` (1,929), not `observe.ts`.
- **Effect:** an implementer following the examples would split the wrong files and leave the
  largest engine monolith untouched.
- **Fix:** use the measured inventory in [step 1](step-1-inventory.md) as the work list. No
  repository documentation change is proposed for the prompt file (it is outside the
  permitted edit scope in any case).

## F-13 — Low — near-ceiling files can become new ratchet violations

- **Evidence:** fifteen source files sit at 1,400–1,498 lines (e.g. `runner/results.ts` 1,498,
  `engine/bees.ts` 1,497, `tools/registry/labor.ts` 1,494, `tools/registry/machinery.ts` 1,492),
  just below the 1,500 cap and absent from `scripts/file-size-baseline.json`.
- **Effect:** moving shared primitives into one of these files (instead of a new leaf) would
  create a new oversized file and fail `file-size`; the ratchet makes this fail loudly, which
  is good, but avoidable.
- **Fix:** route all extracted shared primitives to new dependency-free leaves or to the
  established leaf modules named in `lat.md/design-decisions.md:59`, never into a
  near-ceiling file. Add a `file-size` run to the proposed gate sequence in
  [step 5](step-5-keep-gates-green.md).

## F-14 — Info (verified working, no fix required)

- `bun run file-size`, `function-size`, `orphans`, `unused-exports`, `cycles` and `arch` all
  pass on the unchanged tree; outputs and exit codes are in [step 5](step-5-keep-gates-green.md). [[lat.md/testing#Testing#Architecture and size gates]]
- `bun run golden` passes 5/5 with 9 assertions; `bun run reference:check` reports
  `Reference year verified (3 seeds, 1 fields, 12 scenarios)`. [[lat.md/scripts-and-tooling#Scripts and tooling#Verification scripts]]
- `bun run check` completed lint → … → `release-check` (catalog hash
  `55ee8970…ca`, 211 realities entries, 65/65 checklist, 1,000 API exports) and was stopped
  only by a 180-second harness timeout during `reference:check`; run standalone,
  `reference:check` passes. [[lat.md/public-api#Public API and runtime#API surface]]
- `lat check` fails with no diagnostics and no `lat` CLI is installed; this is an environment
  blocker, not a repository defect. The link migration list in step 4 must therefore be
  verified by a working `lat check` after implementation. [[lat.md/api-barrels#API barrels]]

## Recommended fix order

1. **F-01, F-02** — split the two largest files first; they are the biggest review burden and
   F-02 needs the 800-line function gate respected from the first move.
2. **F-05, F-06** — apply the already-established per-group/per-action registry patterns.
3. **F-07, F-08** — finish the two data-array splits; verify row order by hash and handle the
   unused-export baseline keys (F-10) in the same commits.
4. **F-03** — split `dispatcher.ts` last among the behavior files, because its hub re-exports
   gate the entire operator API; require `api:check` + golden + `reference:check` equality.
5. **F-04** — extract only the three work-order leaves that the documented import direction
   permits; leave the two hub builders alone.
6. **F-11** — retarget `lat.md` links in the same commits as F-07/F-03 and verify with a
   working `lat check` once available.
7. **F-09, F-12, F-13** — process/guardrail items: commit a smaller file-size baseline, use
   the measured inventory, and keep extracted code out of near-ceiling files.
8. **F-14** — no work. Re-run the full baseline after every batch; golden hashes and the
   reference-year artifact must not change for a pure module move.

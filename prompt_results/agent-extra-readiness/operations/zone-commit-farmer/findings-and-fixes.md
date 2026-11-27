# Findings and fixes — zone-commit farmer

Severity order: Critical → High → Medium → Low. Every finding cites a file/symbol pair with its live-caller chain or a fixed-seed `--seed 1` probe that produced the observed result. All probe outputs are summarized in [README.md](README.md) and were produced with `FARMBENCH_DATA_DIR=/tmp/opencode/probe-operations-06`, `bun` from `/workspace/.tools`, no live model provider.

No Critical finding was confirmed: the live scheduler path does complete zones, refuses incomplete zones, and does not double-apply through its own `newlyCompletedZones` gate. The findings below are real contract/correctness gaps nonetheless.

---

## F1 — High: zoned composition uses hardcoded factors, so the "legacy whole-field multiplier" is wrong outside conventional/default cases

**File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#applyProportionalFieldEffect:94-179` — till residue `* zoneFactor(0.5, fraction)` (`:117`), weed seedbank `* zoneFactor(0.5, fraction)` (`:118`,`:150`), phosphorus `* zoneFactor(0.7, fraction)` (`:120`), mulch `0.6` (`:132`), roll `0.9` (`:141`). The legacy whole-field path is `src/farmbench/engine/crop-operations.ts#applyFieldOperationCompletion:1000-1180`, which uses `tillagePolicyFor(field).residueRetention` (`:1103`,`:1164`) and `mechanicalSeedbankAfter(seedbank, weedToolDecision(...).efficacy, false)` (`:1051-1089`).

**Live-caller chain:** `scheduler/index.ts#runScheduler:452` → `zone-commit.ts#applyZoneCompletion:81` → `#applyProportionalFieldEffect:94` → `#zoneFactor:43`; the corresponding whole-field path is `scheduler/index.ts:1204` → `crop-operations.ts#applyFieldOperationCompletion:1000` → `tillage-policy.ts#tillagePolicyFor:68` / `application-constraints.ts#weedToolDecision:714`.

**`--seed 1` probe:** reduced-till field (tillageSystem `reduced`, `residueRetention 0.65`), two 20-acre zones, starting residue 1000 — zoned composition `500.00000000000006`, legacy whole-field `650`, `match: false` (probe `final.ts#reducedTill`). Weeder on medium weeds, seedbank 0.3 — zoned `0.15`, legacy `0.2175`, `match: false` (probe `weed.ts`). By contrast conventional till composes correctly (`1000 → 707.1 → 500`, probe `composition.ts`), which is why the defect hides in the default run.

**Impact:** `lat.md/scheduler.md#Coverage encoding and zone commits:23` claims committing every zone composes to the legacy whole-field multiplier. For reduced/strip/ridge tillage and for off-label or medium-weed passes the composed multiplier is materially different, so a zone-committing agent gets different physics than an otherwise identical whole-field agent — a comparability and correctness break.

**Fix:** (1) Pass the legacy factors into `applyZoneCompletion` (e.g. via `order.effectData` or a new argument) computed from `tillagePolicyFor(field).residueRetention` and `weedToolDecision`+`mechanicalSeedbankAfter`, and use those as the `factor` in `zoneFactor` so `Π zoneFactor(f_i) === legacyFactor` by construction. (2) Mirror the remaining legacy field effects (compaction, organic matter, plow flag, failed-stand clearing) or route both paths through one shared completion helper. (3) Add a metamorphic test over all `TILLAGE_POLICIES` entries and weed stages asserting zoned composition equals whole-field completion.

---

## F2 — High: `applyZoneCompletion` does not stamp idempotency; a repeated completion double-applies and reports success

**File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion:65-91` — line 89 is `void commitZone;`; the imported `commitZone` is never called. The guard at `:74` checks `order.committedZones?.includes(zoneId)` on the *passed* order, which the live caller has not yet stamped. `src/farmbench/engine/scheduler/work-orders.ts#commitZone:963-975` is the only real stamper, called at `scheduler/index.ts:459`.

**Live-caller chain:** `scheduler/index.ts:447-461` (`newlyCompletedZones` → `applyZoneCompletion` at `:452` → `commitZone` at `:459`). The helper's own source contract (`zone-commit.ts:13-14`) and `lat.md/engine-support.md#Zone commits and spatial health:57` say the bit is stamped by the commit helper and re-commit is a strict no-op.

**`--seed 1` probe:** `composition.ts#applyStamp` — after `applyZoneCompletion`, the caller's `committedZones` is `[]` and the returned state's work order has no `committedZones`. `final.ts#doubleApply` — calling `applyZoneCompletion(s, order, 'Z-01', clock)` twice with the same unstamped order: residue `1000 → 707.106 → 500.0`, `secondCommitted: true`. Contrast `composition.ts#idempotency` — when the caller *does* stamp between calls, the second call returns `committed:false`, identical state reference, `event:null`.

**Impact:** the "exactly once" guarantee is enforced by an external step that the named helper does not perform. Any direct caller (future tool, test, or alternate dispatcher path) that retries a completion double-applies the field effect and is told it succeeded — the suspected double-stamp seam in the audit brief.

**Fix:** (1) Have `applyZoneCompletion` call `commitZone` internally and return the stamped `order` in `ZoneCommitResult`; remove the external `commitZone` call at `scheduler/index.ts:459` (or assert it is a no-op). (2) Keep the pre-effect guard so a re-entry with the returned order returns `committed:false` and the identical state reference. (3) Add a regression test that a second call with the returned order is a no-op.

---

## F3 — Medium: `applyZoneDECommit` has no internal idempotency; re-entry re-applies zone nutrients and re-consumes inventory

**File/symbol:** `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit:90-471`. Its doc (`:85-89`) claims idempotency via `committedZones`, but there is no `committedZones` check; the `fertilize` branch (`:320-370`) calls `applyFertilizerToZones` unconditionally, and `consumeFertilizer`/`consumeSpray` (`:551-621`) debit inventory each call.

**Live-caller chain:** `scheduler/index.ts:472` (inside the per-zone commit loop, on an order already stamped at `:459`) and `:1225-1237` (whole-field-rate fan-out over field zones at completion). The live path is safe only because `newlyCompletedZones` (`work-orders.ts:946`) prevents re-entry.

**`--seed 1` probe:** `composition.ts#spatialHealth` — zoned `fertilize` on Z-01: nitrate `50 → 162.085` after the first call, `→ 274.170` after a second call on the same order; `reapplyChangedState: true`; `zoneApplicationLogs` key `WO-FERT-TEST:Z-01`. Z-02 stayed at 50, so per-zone isolation itself is correct.

**Impact:** the documented idempotency contract is false for the helper; a duplicate event (e.g. a replay that re-runs the D/E branch) would double-apply nutrients/spray and double-debit inventory. Note a naive `committedZones` guard is wrong here: the caller passes an already-stamped order, so such a guard would suppress every live D/E effect.

**Fix:** (1) Add an applied-marker guard keyed by state, not the commit bit — check `field.zoneApplicationLogs?.[\`${order.id}:${zoneId}\`]` (and add markers for irrigate/plant/harvest) and early-return if present. (2) Return `state + applied boolean` from `applyZoneDECommit` so duplicates are observable. (3) Add a regression test that double-invocation leaves zone soils and inventory unchanged.

---

## F4 — Medium: the agent cannot observe zone coverage or the whole-field multiplier before or after commit

**File/symbol:** `src/farmbench/engine/observe.ts#buildObservation:895` (field projection around `:1139`) exposes `residueKgHa` but no `coverage`/`committedZones`/`zoneProgress`/`fieldMultiplier`; `src/farmbench/tools/registry/observe.ts#observeToolEntries` exposes `get_zone_detail` whose `progress` is `{}` and which carries no coverage/multiplier. `lat.md/tools.md#Observations:19-24` promises fields/work orders in the agent view.

**Live-caller chain:** dispatcher `get_observation` → `buildObservation` (probe `orientation.ts`, `ok:true`); `get_zone_detail` → zone read (probe `final.ts`, `ok:true`).

**`--seed 1` probe:** `obsMentionsCoverage: false`, `obsMentionsMultiplier: false`, `obsBeforeResidue: null`; `zoneDetail.progress: {}`; after completion `obsWorkOrderCount: 0` because terminal work orders are filtered (probe `dispatcher.ts`). The seed-1 realism field is a single zone `Z-01` (40 ac), and no tool exists to split fields into multiple zones.

**Impact:** the persona's step "watch the whole-field multiplier after each commit" cannot be performed through the public tool surface; even the post-commit residue change is only visible as a bare `residueKgHa` key with no baseline or factor.

**Fix:** add `coverage`, `committedZones`, `zoneProgress`, and a defined `fieldMultiplier` to the observation `fields[]`/`workOrders[]`; retain terminal work orders in a bounded `recentWorkOrders`; extend `get_zone_detail` with coverage state; expose a staging tool for multi-zone fields under `realism_v1`.

---

## F5 — Medium: no public tool can retry a completion or test idempotency; the named helpers are not exported

**File/symbol:** `src/farmbench/engine/scheduler/zone-commit.ts#applyZoneCompletion` and `src/farmbench/engine/crop-zone-commit.ts#applyZoneDECommit` have no registration in `src/farmbench/tools/registry/**` and no re-export in `src/farmbench/public/**` (grep of both returned no matches). The registry's zone tools are read-only: `get_zone_detail`, `get_zone_alerts`, `get_management_zones`.

**Live-caller chain:** the only callers are engine-internal (`scheduler/index.ts:452`, `:472`, `:1229`); no dispatcher route reaches them.

**`--seed 1` probe:** `dispatcher.ts` — `hasCommitZoneTool: false`, and `availableTools` filtered by `/zone|commit|coverage/i` is `[]`. The persona's "retries a completion to test idempotency" step has no callable tool.

**Fix:** expose a read-only `get_zone_commit_status` tool returning per-zone `zoneProgress`/`committedZones` and, if retry must be testable through tools, a guarded `recommit_zone` tool that calls `applyZoneCompletion` with the persisted committed order and asserts a no-op. Re-export the helper types from the appropriate public barrel if external callers are intended.

---

## F6 — Medium: no fixed-seed year produces evidence that composition holds

**File/symbol:** `docs/reference/scripted-year-baseline.json:5` (`"ruleset": "standard"`); `scripts/check-reference-year.ts` (recomputes the standard seeded year only); `src/farmbench/runner/scripted.ts#runScriptedFarmYear`. `lat.md/runner-scripts.md#Scripted farm driver:7-11` and `lat.md/validity-evidence.md#Baselines:7-11` define the artifact as reproducibility evidence.

**Live-caller chain:** `package.json` `reference:year` / `reference:check` → `scripts/check-reference-year.ts` → dispatcher standard year; no `realism_v1` zoned scenario is wired into the published reference path.

**`--seed 1` probe:** `bun run farmbench run --seed 1` → 1460 steps, hash `8a648f99…`; scripted driver → 1 harvested lot, 671688 crop-sale cents, but zero zones. `orientation.ts` → realism field has one zone equal to the whole field. No `ZONE_COMPLETE` event or per-zone factor is recorded in any artifact, and the reduced-till mismatch (F1) does not fail any check.

**Impact:** the central composition guarantee is cosmetic from the benchmark's evidence perspective — no committed artifact can distinguish correct composition from the hardcoded-factor bug.

**Fix:** publish a seeded `realism_v1` multi-zone reference that records per-zone commit events and the composed multiplier, and add a metamorphic check that fails on divergence from the legacy whole-field result across tillage/weed configurations.

---

## F7 — Low: `isOrderCoverageComplete` is a published helper with no live caller

**File/symbol:** `src/farmbench/engine/scheduler/work-orders.ts#isOrderCoverageComplete:940-943`. `lat.md/scheduler.md#Coverage and zones:17` says it "decides closure".

**Live-caller chain:** none — `grep isOrderCoverageComplete` over `src/`, `scripts/`, `tests/` returns only the definition. Closure is actually `progressPct >= 100 ? completeWorkOrder(next)` at `work-orders.ts:911` inside `advanceWorkOrder`.

**`--seed 1` probe:** dispatcher completion reached `status: complete`, `coverage.doneAcres: 40`, with no call to the named helper (static call-site enumeration).

**Fix:** call `isOrderCoverageComplete` in the closure decision at `work-orders.ts:911` (use it as the predicate), or delete the function and correct `lat.md/scheduler.md#Coverage and zones` so the docs do not advertise a dead helper.

---

## Severity summary

| ID | Severity | One-line |
|---|---|---|
| F1 | High | Hardcoded `0.5/0.9/0.7` zone factors compose to the wrong multiplier for reduced tillage (`500` vs `650`) and weeder/medium weeds (`0.15` vs `0.2175`) |
| F2 | High | `applyZoneCompletion` never stamps (`void commitZone`); retrying with the same order double-applies (`707 → 500`) and reports `committed: true` |
| F3 | Medium | `applyZoneDECommit` has no internal idempotency; re-entry doubles zone nitrate (`162 → 274`) and would double-consume inventory |
| F4 | Medium | Observation and `get_zone_detail` expose no coverage, committed zones, or field multiplier before or after commit |
| F5 | Medium | No public tool to retry/commit a zone; `applyZoneCompletion`/`applyZoneDECommit` absent from registry and public barrels |
| F6 | Medium | Published `--seed 1` year is `standard`, single-zone realism, and records no composition evidence; hardcoded-factor bug fails no check |
| F7 | Low | `isOrderCoverageComplete` has no live caller despite docs calling it the closure decision |

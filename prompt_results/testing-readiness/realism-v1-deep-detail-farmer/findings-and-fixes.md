# Findings and fixes — realism_v1 deep-detail farmer

Severity-ranked. Every fix below is **prose only** — no source, rule, fixture, or `lat.md` file was edited. Line numbers were verified against the current tree during this session. Cross-references to `agent-readiness-v2/` are explicit where the issue is already recorded there.

## Severity summary

| ID | Severity | Status | Finding |
|---|---|---|---|
| F1 | **Critical** | NEW (code + runtime) | `individual` detail crashes on first growth tick: fractional `ageDays` vs integer invariant |
| F2 | **High** | Re-confirms v2 crops-only F-14 | Explicit standard flags change the state hash |
| F3 | **High** | Re-confirms v2 crops-only F-15 | `realism_v1` wires `supplyShocks` physics beyond the documented spatial/cohort scope |
| F4 | **Medium-High** | NEW | 1 m work-order coverage masks are capped out on ordinary fields, and order `cellM` is decoupled from run config |
| F5 | **Medium** | Re-confirms v2 precision-agronomy PA-4 | `get_management_zones` still reads only `field.zones` |
| F6 | **Medium** | NEW | Grid/detail ticks are not named canonical systems, so the divergence guard cannot assert them |
| F7 | **Low** | NEW | `applyProportionalFieldEffect` is private; `void commitZone` and doc wording misstate where the commit bit is stamped |
| F8 | **Low** | NEW | Work-order mask `workedFraction` cross-check is computed and discarded |
| F9 | **Low** | NEW | Non-cropped night tick leaves stale checksum in `lastGridTickStats` |
| F10 | **Low** | Re-confirms v2 crops-only F14 | `standard` + non-herd livestock override is recorded in hashed state |

---

## F1 — `individual` livestock detail is unreachable past day 1 (Critical)

**Evidence (runtime).** `probe-crash-isolation.ts`: `realism_v1/cellM1/individual`, `realism_v1/cellM10/individual`, and `standard/individual override` each threw after one `endPhase`: `herd H-001 animal H-001-A0001 is invalid`; the offending animal carried `ageDays: 0.25`. `realism_v1/cohort`, `realism_v1/herd`, and `standard/default` all completed 8 ticks.

**Cause (code).** `advanceAnimalsGrowth` in `src/farmbench/engine/livestock-cohorts.ts#advanceAnimalsGrowth` (`:601-620`) adds `0.25` per tick and stores `Math.round(ageDays*100)/100` at `:617`. `assertRealismContracts` at `src/farmbench/engine/state/invariants-advanced-systems.ts:366` requires `isBoundedInteger(animal.ageDays, 0, 20_000)`. `advanceHerdDetail` calls `advanceAnimalsGrowth` at `livestock-detail-tick.ts:254`, and `assertStateInvariants` runs on every tick (`tick.ts:94`).

**Proposed fix (prose).** Decide one canonical representation for per-head age and make writer and invariant agree: either store whole days on animals (accumulate the 0.25 tick increment in a separate bounded fraction field, or round the stored `ageDays` to an integer while keeping a fractional internal accumulator for growth-curve evaluation), or relax the invariant to accept bounded quarter-day multiples consistently across `AnimalState`. Apply the same change to both `advanceAnimalsGrowth` (`livestock-cohorts.ts:609,617`) and any purchase-gap writer (`livestock-detail-tick.ts:162`) so no path can emit a fractional value. Add a regression that runs a seeded `detail:'individual'` run for at least two `endPhase` calls and asserts no invariant throw and integer-valued `ageDays`.

**agent-readiness-v2 relevance.** `cow-farmer/findings-and-fixes.md#F22` calls `realism_v1` per-tick cost "not re-benchmarked"; this finding supersedes that concern for `individual` — the path is not merely slow, it is broken. Also relevant to `cow-farmer` F10/F11 (herd observability) because individual views cannot be sustained.

---

## F2 — Explicit standard flags change the state hash (High)

**Evidence (runtime).** `probe2`: for seeds 1 and 2, `createRun({seed})` and `createRun({seed, rulesetId:'standard', spatial:{cellM:10}, livestockDetail:'herd'})` produced different opening and per-tick hashes (seed 1 opening `a103cd89…` vs `b1305710…`).

**Cause (code).** `createRun` only builds a config when an explicit selection field is present (`facade.ts:91-99`), then stores it on state via `applyRunConfigToState` (`run-config.ts:336`); `stateHash` hashes the whole state. The CLI supplies `rulesetId` whenever `--ruleset standard` is passed (`cli/commands/run.ts:176-177,199`).

**Proposed fix (prose).** Make run-config presence hash-neutral for a fully default standard selection: omit a resolved config from the hashed state when every field equals the frozen standard defaults (no-op fast path), or exclude `state.runConfig` from the canonical hash and bind ruleset identity through provenance instead. Define one canonical "explicit standard" form and ensure `parseRulesetId('standard')` + default spatial/herd detail yields the same state bytes as the no-flag path. Keep the golden no-op hash unchanged and add a regression comparing both paths.

**agent-readiness-v2 relevance.** Already recorded as `crops-only-farmer` F-14 (`findings-and-fixes.md:132-137`, "explicit `standard` flagged runs hash differently"). Re-confirmed here; fix once, cross-reference from both audits.

---

## F3 — `realism_v1` adds `supplyShocks` physics beyond the documented scope (High)

**Evidence (runtime + code).** `probe2`: `catalogSystemOptions(catalog,'realism_v1')` keys `["equipment","climateCatalog","supplyShocks","ecosystemPrograms"]`; `standardSystemNames` for realism includes `supplyShocks`, standard does not. `systems.ts:82-89` wires `createSupplyShockSystem` when `catalog.supplyShocks` exists.

**Proposed fix (prose).** Either document in `README.md#Rulesets` and `lat.md/architecture#Rulesets and comparability` that realism additionally enables catalog supply shocks, climate regimes, equipment physics and ecosystem programs (so comparability bans are honest), or gate `supplyShocks` behind its own explicit opt-in so `realism_v1` changes only spatial/cohort fidelity as advertised. If gated, add a test that `standardSystemNames` is unchanged by realism flags.

**agent-readiness-v2 relevance.** Already recorded as `crops-only-farmer` F-15 (`findings-and-fixes.md:139-144`), and noted in `README.md:21-22`. Re-confirmed; no new physics source introduced here.

---

## F4 — 1 m coverage masks are capped out; order `cellM` is decoupled from run config (Medium-High)

**Evidence (runtime).** `probe3`: `coverageGridForOrder` on a 40-acre field returns `null` for `cellM:1` (161,874 cells over `WORK_ORDER_MASK_CELL_CAP=100_000`), producing the fallback note; `cellM:5` → 6,561-cell true mask, `cellM:10` → 1,681-cell true mask. `createWorkOrder` defaults `coverage.cellM` to 10 (`work-orders.ts:369`); the zone tool defaults caller `cellM` to 10 (`registry-work-order-zones.ts:257-259`).

**Proposed fix (prose).** Thread `runConfig.spatial.cellM` into work-order creation so a realism run's coverage mask matches its grid truth, and revisit the cap: either raise `WORK_ORDER_MASK_CELL_CAP` with a memory budget, or document that 1 m coverage degrades to permille bands on all fields above ~25 acres and surface that degradation to the agent (e.g. a `maskDegraded` flag in the coverage view and a work-order note). Add a test that a seeded 1 m realism run with a zoned till order produces a true cell mask (or an explicitly reported fallback) rather than silently degrading.

**agent-readiness-v2 relevance.** Adjacent to `precision-agronomy` PA-2/PA-5 (zone tools and VRI under `standard`); this is the realism-side twin: zones exist but their 1 m coverage masks do not. Cite `precision-agronomy-farmer/findings-and-fixes.md` PA-2/PA-5 when fixing zone coverage holistically.

---

## F5 — `get_management_zones` still reads only the realism zone seam (Medium)

**Evidence (code).** `describeFieldZones` (`field-zones.ts:450,469`) uses `field.zones ?? []`; `get_management_zones` delegates to it. Under a `precision_grid` soil test on `standard`, `managementZones` are invisible. By contrast, current `get_zone_detail` already falls back to `field.managementZones ?? []` (`tools/registry/observability.ts:234`) — so the v2 NEW-2 finding appears fixed in the current tree.

**Proposed fix (prose).** Merge `field.managementZones` into `describeFieldZones` rows when `field.zones` is empty, labelling the source, so `get_management_zones` and `get_zone_detail` agree; add a regression with a standard soil test followed by both reads.

**agent-readiness-v2 relevance.** Verbatim v2 `precision-agronomy-farmer` PA-4 (still open) and NEW-2 (apparently fixed here) — cite `agent-readiness-v2/precision-agronomy-farmer/findings-and-fixes.md:58-64,202-206`.

---

## F6 — Grid/detail ticks are not named systems, so the guard cannot assert them (Medium)

**Evidence (code).** `CANONICAL_SYSTEM_ORDER` (`tick.ts:18-34`) and `createStandardSystems` (`systems.ts:126-178`) contain no grid-tick or detail-tick slot; grid tick is embedded in agronomy (`agronomy.ts:1082`) and detail tick in livestock (`livestock-tick.ts:1015`). Divergence guard `assertSameSystemSet` compares names only.

**Proposed fix (prose).** Either give grid/detail their own named tick systems with slots in `CANONICAL_SYSTEM_ORDER` (a golden-review change) and include them in `standardSystemNames`, or update `lat.md/simulation#Tick ordering` and `lat.md/spatial-realism#Grid truth` to state explicitly that these are sub-steps of the agronomy/livestock slots and therefore covered transitively. If kept embedded, add an assertion that a realism run with `gridRef`+`zones` actually executed a grid tick (e.g. non-empty `lastGridTickStats`) rather than relying on the system-set guard.

**agent-readiness-v2 relevance.** Supports `adaptive-strategy-switching-farmer` stage-7 "systems never diverge" claims, which rely on the same name-set guard; document the limitation for realism specifically.

---

## F7 — Zone-commit helper visibility and wording (Low)

**Evidence (code).** `applyProportionalFieldEffect` is a private function at `zone-commit.ts:94`; `applyZoneCompletion` imports `commitZone` but only does `void commitZone` (`:89`), while the caller stamps the bit at `scheduler/index.ts:408`. The doc comment at `:61-63` says `applyZoneCompletion` "stamps the idempotent bit", which is done by the caller. Probe verified idempotency holds when the stamped order is passed.

**Proposed fix (prose).** Either export `applyProportionalFieldEffect` as a named pure helper (so it can be directly unit-tested against the legacy multiplier) or keep it private but remove the misleading import/`void` and rewrite the comment to say the scheduler caller stamps the commit bit. Do not change the composition math — it was verified correct.

**agent-readiness-v2 relevance.** Zone commits are cited as working in `crops-only-farmer/stage-3-work-orders.md`; keep that claim valid.

---

## F8 — Dead `workedFraction` cross-check (Low)

**Evidence (code).** `work-orders.ts:850-851` computes `const impliedAcres = workedFraction(mask) * order.acres; void impliedAcres;` while the comment at `:834-838` claims the mask is cross-checked within one cell.

**Proposed fix (prose).** Either assert `|impliedAcres - doneAcres| <= oneCellAcres` (with a fallback note when it exceeds tolerance) or delete the computation and correct the comment to say acres math is authoritative and the mask is derived from it. Add a property test over random zone splits/cellM.

**agent-readiness-v2 relevance.** None recorded; low-risk hygiene.

---

## F9 — Stale night checksum on non-cropped gridded fields (Low)

**Evidence (runtime + code).** `probe6`: `lastGridTickStats()` night checksum `7b95519d` vs `snapshotFieldGrid` checksum `d4a81213`. In `applyGridTickToState`, the night branch for non-cropped fields clears dirty chunks (`grid-tick.ts:736-752`) without calling `refreshChecksum`, while the cropped branch does (`:721`).

**Proposed fix (prose).** Call `refreshChecksum(entry)` in the non-cropped night branch before pushing stats, or document that the diagnostic checksum is refreshed only at cropped night close. Persisted snapshots are internally consistent, so this is diagnostics-only.

**agent-readiness-v2 relevance.** None recorded.

---

## F10 — `standard` + non-herd detail override is recorded (Low)

**Evidence (runtime + code).** `resolveLivestockDetail('standard','individual') => individual` (`run-config.ts:121-124`), and `standard/individual override` crashes exactly like realism/individual (F1). The comment at `:121-122` explicitly says "record it, behavior same", but the behavior is not the same.

**Proposed fix (prose).** Reject non-`herd` overrides when `rulesetId === 'standard'` at config resolution, or make the override inert for physics (not stored in the hashed config). Fold into the F2 hash-neutrality change.

**agent-readiness-v2 relevance.** `crops-only-farmer` F-14 (`findings-and-fixes.md:132-137`).

---

## What held (do not break these)

- Config parsers fail closed on unknown ruleset, cellM and detail (probe1).
- `realism_v1` opening attaches zones/gridRef/zoneSoils only for realism; standard emits none; the `cellM` override is respected in the gridRef (`scenario.ts:377-390`, probe1).
- `get_zone_detail` and `get_grid_status` are bounded (25-cell pages), and `get_herd_status detail=individual` is a safe read (probe1, probe3, probe4, probe5).
- Cap constants and caps are enforced: 100,000 cells / 512 runs for masks, 2,500 / 250 / 50 / 256 / 400 for animal detail (probe3).
- `zoneFactor` composes exactly and coverage progress is acres-exact; `assertCoverageInvariants` passes on all mask/fallback paths (probe3).
- Divergence guard throws on system-set mismatch (probe2).
- Grid snapshot and dirty-chunk delta round-trip exactly, with checksum verification and cache reset (probe6).
- Hidden-truth hygiene observed in realism readers: no raw raster dump, no unbounded individual table.

## Validation note

`lat.md/` was intentionally not modified — the operator explicitly required analysis-only with no knowledge-graph edits — so there is no graph change to validate. A read-only `lat check` was run and returned `Check failed` with no diagnostics (consistent with prior audits' note that the CLI is not fully installed here); no fix was attempted. No canonical order, golden fixture, or rule file was touched. All line numbers were checked against the current files, and every runtime claim above is backed by a named probe under `/tmp/opencode/realism-v1-deep-detail-farmer/`.

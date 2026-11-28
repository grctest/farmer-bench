# Findings and fixes — Grape vineyard block (`grape`)

Ranked by severity. Every finding carries an exact file/symbol fix and a positive and negative regression scenario. All open findings are **source-verified** against the current working tree; no runtime success is claimed. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve IDs.

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (empty field selected for a priced perennial block, optional `wellbeing` seam absent unless stated), horizon one 365-day crop year with a second-year replay for state persistence. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, perennial source mtimes 2026-11-27/28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs, not to establish current status. Success at runtime is never claimed from source alone.

## Open findings (7)

### High

#### P-02 — Harvest quality factor can exceed the 1.0 invariant bound in later years

`perennialBlockFactor` (`engine/perennial-blocks.ts:713-745`) clamps the multiplier to [0.6, 1.2] and `harvestBlock:489,513` persists the unmodified factor through `recordBlockYield`, which stores `round(yieldScore*100)/100` without an upper bound (`engine/perennial-blocks.ts:420-460`). For the `grape` block (bearingAgeYears 3), base `0.25 + age/(bearing×1.5)` can exceed 1 from age 4, and the 1.2 clamp can be reached later; `assertCropAnimalCareState` (`invariants-extra.ts:456-460`) requires score ≤ 1, so a multi-year replay harvest at that age throws on the following tick. Source-derived arithmetic; not runtime-probed and not reachable in a single 365-day run for grape.

**Fix:** Clamp the persisted annual score to [0, 1] inside `recordBlockYield` while keeping the >1 quality multiplier in `harvestBlock` yield math, or raise the invariant bound with a documented rationale in `invariants-extra.ts#assertCropAnimalCareState`.

**Positive regression:** A first-bearing harvest stores ≤1 and survives the next tick.

**Negative regression:** A later-age harvest stores a bounded score and never breaches the invariant.

### Medium

#### P-03 — Declared `establish_perennial_block` schema admits `crop_id` but the handler ignores it

`tools/registry/perennial-blocks.ts:135` lists `crop_id` in `inputSchema.properties` and `:161-163` makes it a valid required alternative, but the handler reads only `stringArgAny(input, 'cropId', 'crop')` at `:183`. A schema-valid call carrying only `crop_id: 'grape'` yields an empty crop id and is rejected `UNKNOWN_PRODUCT` before any work.

**Fix:** Add `'crop_id'` to the `stringArgAny` list at `tools/registry/perennial-blocks.ts:183`, or remove it from the declared schema at `:135,161-163`.

**Positive regression:** `crop_id: 'grape'` establishes a block with the published grape profile.

**Negative regression:** An unknown crop id returns `UNKNOWN_PRODUCT` with no ledger posting or structure.

#### P-04 — Owner-hour gate is a no-op without the `wellbeing` seam

`perennialCapacityGate` (`tools/registry/perennial-blocks.ts:42-64`) returns `undefined` when `extendedSystems.wellbeing` is absent, so `establish`/`prune`/`thin`/`harvest`/`remove` charge cash and mutate state with no capacity check when that optional seam is omitted. `chargePerennialHours` (`:66-87`) is likewise skipped. The advertised work constraint is conditional.

**Fix:** Use a default owner-hour budget from `OWNER_OPERATOR_BANDS` when the wellbeing seam is absent, or document the seam as a prerequisite in `get_perennial_profiles`.

**Positive regression:** With the seam present, a sixth daily work action returns `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day` and no state mutation.

**Negative regression:** With no seam, the no-cap behaviour is explicitly documented rather than silently uncapped.

### Low

#### P-05 — `blockStructureId` is module-private

The prompt cites `perennial-blocks.ts#blockStructureId`, but source defines it as a non-exported function (`engine/perennial-blocks.ts:179-181`). The id is correctly projected through `data.navAssetId` (`:292`) and `get_perennial_status` (`tools/registry/perennial-blocks.ts:521`).

**Fix:** Export the helper if external verification is intended, or reference `data.navAssetId` in docs.

**Positive regression:** A consumer can compute `PERENNIAL-<fieldId>` from a field id.

**Negative regression:** No behaviour change; only documentation drift is removed.

#### P-06 — Prompt's 'age-based salvage' premise is stale

Current `removeBlock` (`engine/perennial-blocks.ts:648-710`) credits `structure.resaleValueCents` with `salvageBasis: 'structure-resale'` and the tool description says '(no age adjustment)' (`tools/registry/perennial-blocks.ts:422`). There is no age term in source; current `lat.md/crops.md` agrees. This finding belongs to the prior committed-artifact, not current source.

**Fix:** Update the audit prompt to cite the current structure-resale basis; no code change needed.

**Positive regression:** Removal after wear credits the decayed resale value, not establishment cost.

**Negative regression:** No age-based salvage formula exists anywhere in `perennial-blocks.ts`.

#### P-08 — Prompt's 'undepreciated block NAV' premise is stale

The prompt asks to verify that the block structure contributes to `computeNav` undepreciated. Source adds the structure at condition 100 (`engine/perennial-blocks.ts:272-279`) and it does contribute to `computeNav` (`scoring.ts:757`), but `structuresWearNight` (`finance/household-night.ts:14-27`) decrements condition every 30 days through `applyStructureConditionWrite` (`machinery.ts:433-440`), which recomputes `resaleValueCents` from the stamped full-condition basis. NAV therefore declines with wear; the premise is stale, not a code defect.

**Fix:** Update the audit prompt and `lat.md/crops.md` to describe the wear-adjusted block NAV; no code change needed.

**Positive regression:** A freshly established block contributes full establishment value to NAV at condition 100.

**Negative regression:** After 30 simulated days the structure condition and NAV basis fall together and never below zero.

## Economic / disclosure (not a defect)

#### P-07 — No in-horizon monetization for `grape`

age = `yearIndex − establishedYearIndex + 1`; `harvestBlock` returns `NOT_BEARING` while age < 3 (`engine/perennial-blocks.ts:476-477`). A single 365-day run cannot bear grape, so `get_perennial_profiles` publishes `noMonetizationPath: true` and `yearsToBearing: 3` (`tools/registry/perennial-blocks.ts:474-475`) and `get_perennial_status` publishes `paybackBeyondHorizon` plus a warning (`:533-549`). The block is a capital/NAV play; no profitability claim is inferred from source alone.

**Fix:** No code fix needed. Keep the disclosure in both read tools and in `lat.md/crops.md`.

**Positive regression:** A new grape block shows `noMonetizationPath: true` before commitment.

**Negative regression:** A forged in-year `harvestBlock` still returns `NOT_BEARING` and mints no lot.

## Now fixed since the 2026-11-27 artifacts

### P-01 — `record_block_yield` could persist a score >1 and crash the next tick (was Critical; **NOW FIXED**)

Prior report: the registry accepted any finite non-negative `yieldScore`, while `recordBlockYield` stored `round(yieldScore*100)/100` and `assertCropAnimalCareState` (`invariants-extra.ts:456-460`) requires every stored score ≤ 1; a call with `yieldScore: 5` therefore succeeded synchronously and made the next `runTick` throw.

**Current source:** No code fix needed: current `tools/registry/perennial-blocks.ts:387-398` rejects any `yieldScore` that is non-finite, < 0 or > 1 with `PRECONDITION_FAILED` before calling `recordBlockYield`, and returns `advisory: true` with the reason.

**Positive regression (now expected):** An advisory score of 0.4 persists with `advisory: true` and the next tick passes invariants.

**Negative regression (still expected):** A score of 5 returns `PRECONDITION_FAILED` with no state mutation and no invariant failure.

## Resolved premises from the prior report

- `FIELD_OCCUPIED` guard for non-empty fields is now present (`fb42f5d2`, 2026-11-27).
- `DUPLICATE_LOT` and advisory-aware `ALREADY_HARVESTED` guards are now present in `harvestBlock`.
- Strawberry's fast-bearing yield/price is explicitly tagged `FAST_BEARING_PERENNIAL_PROVISIONAL`; no acceleration exists.

# Findings and fixes — Apple orchard block (`apple`)

Ranked by severity. Every finding carries an exact file/symbol fix and a positive and negative regression scenario. All findings are **source-verified** unless labelled **historical**/**committed-artifact**. No runtime success is claimed; the 2026-11-26 reports in this folder are dated artifacts used only to preserve IDs/suggest probes.

## Critical

### P-01 — `record_block_yield` can persist a score >1 and crash the next tick
`record_block_yield` (`src/farmbench/tools/registry/perennial-blocks.ts:383-399`) forwards any finite `yieldScore ≥ 0` to `recordBlockYield` (`src/farmbench/engine/perennial-blocks.ts:420-460`, which only rejects non-finite/negative at `:431`). The stored `score` (`round(yieldScore*100)/100`, `:453`) is checked by `assertCropAnimalCareState` (`src/farmbench/engine/state/invariants-extra.ts:456-460`) to be `≤ 1`, and that check is live in `assertStateInvariants` (`invariants.ts:118`). A provider call with `yieldScore: 5` therefore succeeds synchronously and makes the next `runTick` (`tick.ts:102-104`) throw — a caller-triggered harness crash.
**Fix:** bound `yieldScore` to `[0, 1]` in `recordBlockYield` (return the unchanged state or a specific rejection code), and validate in the registry handler before the call.
**Positive regression:** an advisory score of 0.4 on `apple` persists with `advisory: true` and the next tick passes invariants.
**Negative regression:** a score of 5 returns a rejection with no state mutation and no invariant failure on the next tick.

## High

### P-02 — Harvested quality factor can exceed the 1.0 invariant bound in later years
`perennialBlockFactor` (`:713-745`) clamps to `[0.6, 1.2]`, and `harvestBlock:489/513` persists the unmodified factor via `recordBlockYield`. For `apple` (bearingAgeYears 4), an established block reaches base `0.25 + age/(bearingAgeYears×1.5) > 1` once age exceeds roughly 6; with noise up to ×1.03 the clamped result can be 1.2. `assertCropAnimalCareState` (`invariants-extra.ts:456-460`) requires every stored score ≤1, so a multi-year replay harvest at that age throws on the following tick (source-derived arithmetic; not runtime-probed).
**Fix:** clamp the persisted annual score to `[0, 1]` in `recordBlockYield` while keeping the >1 quality multiplier in `harvestBlock` yield math, or raise the invariant bound with a documented rationale.
**Positive regression:** a first-bearing harvest stores ≤1 and survives the tick.
**Negative regression:** a later-age harvest stores a bounded score and never breaches the invariant.

## Medium

### P-03 — Declared `establish_perennial_block` schema admits `crop_id` but the handler ignores it
`tools/registry/perennial-blocks.ts:135` lists `crop_id` in `inputSchema.properties`, but the handler reads `stringArgAny(input, 'cropId', 'crop')` only (`:183`). A schema-valid call using `crop_id: 'apple'` is rejected `UNKNOWN_PRODUCT` before any work (Low–Medium schema/handler drift).
**Fix:** add `'crop_id'` to the `stringArgAny` list at `:183`, or remove it from the declared schema.
**Positive regression:** `crop_id: 'apple'` establishes a block.
**Negative regression:** an unknown crop id returns `UNKNOWN_PRODUCT` with no ledger posting.

### P-04 — Owner-hour gate is a no-op without the `wellbeing` seam
`perennialCapacityGate` (`tools/registry/perennial-blocks.ts:42-64`) returns `undefined` when `extendedSystems.wellbeing` is absent, so `establish`/`prune`/`thin`/`harvest`/`remove` charge cash and mutate state without any capacity check in runs lacking that optional seam. The advertised work constraint is therefore conditional.
**Fix:** use a default owner-hour budget when the wellbeing seam is absent, or document the seam as a prerequisite in `get_perennial_profiles`.
**Positive regression:** with the seam present, a sixth daily work action returns `OWNER_HOURS_EXCEEDED` with `enablingTool: end_day`.
**Negative regression:** with no seam, behaviour is explicitly documented rather than silently uncapped.

## Low

### P-05 — `blockStructureId` is module-private
The prompt cites `perennial-blocks.ts#blockStructureId` as a symbol; source defines it as a non-exported function (`:179-181`). It is not reachable from the public API; the id is projected via `data.navAssetId` and `get_perennial_status` (`registry/perennial-blocks.ts:509`).
**Fix:** export the helper if external verification is intended, or reference `data.navAssetId` in docs.
**Positive regression:** a consumer can compute the id from a field id.
**Negative regression:** no behaviour change; documentation drift removed.

### P-06 — Prompt's "age-based salvage" premise is stale
Current `removeBlock` (`:668`) credits `structure.resaleValueCents` with `salvageBasis: 'structure-resale'` and the tool description says "(no age adjustment)" (`registry/perennial-blocks.ts:410`). There is no age term in source; current `lat.md/crops.md` agrees. The finding belongs to the prior **committed-artifact** (2026-11-26 P-04), not to current source.
**Fix:** update the audit prompt to cite the current structure-resale basis; no code change needed.
**Positive regression:** removal after wear credits the decayed resale, not establishment cost.
**Negative regression:** no age-based formula is present anywhere in `perennial-blocks.ts`.

## Economic / disclosure (not a defect)

### P-07 — No in-horizon monetization for `apple`
age = yearIndex - establishedYearIndex + 1; `harvestBlock` returns `NOT_BEARING` while age < 4 (`:476-477`). Single 365-day run cannot bear → `get_perennial_profiles` sets `noMonetizationPath: true` and `yearsToBearing: 4` (`tools/registry/perennial-blocks.ts:462-463`). This is disclosed by `get_perennial_profiles` (`noMonetizationPath: true`) and `get_perennial_status` (`paybackBeyondHorizon`). The block is a capital/NAV play, not a 365-day profit source; no profitability claim is made from source alone.

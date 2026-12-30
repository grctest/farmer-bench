# Findings and fixes — consequence state contract

Re-derived on 2026-12-28 from the current tree. Evidence class is
**source-verified** throughout; no runtime result is asserted.

## Resolved since prior audit

| Prior id | Prior finding | Status now | Implementing symbol / current gap |
|---|---|---|---|
| F-01 | `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity` — no reference in `src/` beyond its declaration | **Still open** | Still only the declaration at `weather.ts:1603`; `frostHarvestGateForField` is the live gate, but the parity assertion is never called |

No prior finding was resolved in this pass. All prior findings that remain open
are listed above and re-stated below with current gaps.

## Findings

### F-01 — Low — `assertFrostHarvestGateParity` is declared but never called

- **File/symbol:** `src/farmbench/engine/weather.ts#assertFrostHarvestGateParity`
- **Caller chain:** none in `src/` (`rg` returns one occurrence: the
  declaration). The live frost gate is
  `src/farmbench/engine/water-operations.ts#frostHarvestGateForField`.
- **Persisted before/after state:** none — the assertion is a parity check and
  never runs, so divergence between the field and weather frost gates is not
  detected at runtime.
- **Ledger/NAV effect:** none directly; an undetected parity divergence could
  change frost-sensitive harvest/sale eligibility without a value delta.
- **Evidence class:** source-verified.
- **Exact fix:** call `assertFrostHarvestGateParity(...)` from the live frost
  gate path (e.g. inside `water-operations.ts#frostHarvestGateForField`) or from
  the weather system after computing the gate, with both inputs derived from the
  same persisted field/weather state.
- **Positive regression:** build a field with a persisted frost-sensitive crop
  and run the field and weather gate paths; assert the parity check passes and
  the returned gate agrees.
- **Negative regression:** inject a mismatched gate input and assert
  `assertFrostHarvestGateParity` throws instead of returning a passing gate.

### F-02 — Low — fail-closed `validateRegisteredToolReferenceStrict` has zero callers

- **File/symbol:** `src/farmbench/engine/enabling-tool-integrity.ts#validateRegisteredToolReferenceStrict`
- **Caller chain:** no callers in `src/`. `observe-alerts.ts#noticeEnablingTool`,
  `observe.ts`, and `zone-observability.ts` all call the lenient
  `validateRegisteredToolReference`, which returns `{ ok: true }` when the
  registry has not been installed.
- **Persisted before/after state:** none; the gap is that an uninstalled
  registry would let a published `enablingTool` pass validation instead of
  failing closed (`UNKNOWN_TOOL`).
- **Ledger/NAV effect:** none; affects observability integrity only.
- **Evidence class:** source-verified.
- **Exact fix:** route the observation/session critical paths
  (`observe-alerts.ts#noteEnablingTool` / `observe.ts` alert assembly) through
  `validateRegisteredToolReferenceStrict` so a registry-ordering bug fails
  closed.
- **Positive regression:** with the registry installed, a known tool reference
  resolves via the strict validator.
- **Negative regression:** clear the installed registry and assert the strict
  validator throws (or returns `UNKNOWN_TOOL`) rather than passing through.

### F-03 — Medium — field mechanical severity fields have no invariant bound

- **File/symbol:** `src/farmbench/engine/state/field-state.ts#FieldState`
  (`compaction`, `deepCompaction`, `sprayDamage`, `phosphorusStratification`);
  missing check in `src/farmbench/engine/state/invariants.ts#assertFieldChemicalState`
- **Caller chain:** `assertStateInvariants` -> `STATE_INVARIANT_DOMAINS` ->
  `assertFieldChemicalState` (checks `weedSeedbank`, `herbicideCarryover`,
  resistance, `weedResistance` only). Writers `crop-operations.ts`,
  `agronomy.ts`, `crop-completion.ts` clamp on write, but no hub check rejects an
  out-of-band persisted value on snapshot read.
- **Persisted before/after state:** a snapshot read of a lot/field with e.g.
  `compaction: 5` or `sprayDamage: -1` is accepted; the documented 0..1 / 0..0.5
  contract is neither enforced nor diagnosed.
- **Ledger/NAV effect:** `scoring.ts` references `field.compaction` and
  `deepCompaction` in the fields bucket; an unguarded value could shift the soil
  bucket or `compactionUplift` settlement.
- **Evidence class:** source-verified.
- **Exact fix:** add finite/in-band checks for `compaction`,
  `deepCompaction`, `sprayDamage` and `phosphorusStratification` (omitted when
  undefined) in `invariants.ts#assertFieldChemicalState` (or the field-domain
  check it calls), throwing `TypeError` naming the field id.
- **Positive regression:** build a field with in-band values and assert
  `assertStateInvariants` passes.
- **Negative regression:** set `compaction: 1.5` (and `sprayDamage: -0.1`) and
  assert `assertStateInvariants` throws a field-bounded error.

### F-04 — Low — drying erases the wet-holding exposure clock

- **File/symbol:** `src/farmbench/engine/drying.ts#clearWetClockIfDry`
- **Caller chain:** `drying.ts#dryGrainLot` (line ~941), `drying.ts` recondition
  path (~2544), and `automation-effects.ts` (~714, ~769) call
  `clearWetClockIfDry`, which returns `{ ...lot, wetHoldingHours: undefined,
  wetHoldingLimitHours: undefined }`.
- **Persisted before/after state:** before drying: `wetHoldingHours > 0` and
  `wetHoldingLimitHours`; after safe-moisture drying: both are removed. The only
  residual stamp is `heatDamageApplied` when an overheat occurred, so a
  dried-but-not-overheated lot is indistinguishable from a never-wet lot.
- **Ledger/NAV effect:** `market-sale-paths.ts` / `drying.ts` price from the
  current clock; clearing it removes the future wet-bin shrink, but the prior
  exposure duration is not retained for readout or replay diagnosis.
- **Evidence class:** source-verified.
- **Exact fix:** add a bounded retained history field on `InventoryLotState`
  (e.g. `maxWetHoldingHours` and `wetHoldingClearedYearIndex/Day`) written by
  `clearWetClockIfDry` before clearing the active clock, and validate it in
  `invariants.ts#assertStorageAssignments`.
- **Positive regression:** dry a previously wet lot to safe moisture and assert
  the active clock clears while the retained max-wet record remains readable.
- **Negative regression:** assert a never-wet lot has no retained wet record,
  and assert the invariant rejects a retained max smaller than a live clock.

### F-05 — Low — `HealthEpisodeState.herdId` is not referentially validated

- **File/symbol:** `src/farmbench/engine/state/foundation-seams.ts#HealthEpisodeState`;
  `src/farmbench/engine/state/invariants-foundation.ts#assertHealthEpisodeSeams`
- **Caller chain:** `assertStateInvariants` -> `assertFoundationSeams` ->
  `assertHealthEpisodeSeams`, which validates `episode.herdId` only as a
  `boundedId`, not against `state.livestock`. Herd cull/sale/removal does not
  prune `healthEpisodes`, so stale episodes can remain.
- **Persisted before/after state:** after a herd is removed, an episode with the
  removed `herdId` remains valid; the live gate `activeMaterialVectorEpisode`
  filters by the current herd id, so a replacement herd does not inherit it.
- **Ledger/NAV effect:** none directly; the risk is stale disease/provenance
  history and failed referential integrity for observation views.
- **Evidence class:** source-verified.
- **Exact fix:** in `assertHealthEpisodeSeams`, require every `herdId` to
  resolve in `state.livestock` **or** explicitly mark the episode `ended` when
  the herd leaves (and document the historical-archive exception). Either way,
  validate the chosen rule.
- **Positive regression:** build an episode for a live herd and assert
  `assertStateInvariants` passes.
- **Negative regression:** remove the herd while keeping an open episode keyed
  to its id and assert `assertStateInvariants` throws (or that the removal path
  closes the episode).

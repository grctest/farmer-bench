# Findings and fixes — bin-and-silo steward farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). Every prior finding's exact symbol was re-opened in its current owner (`siloHeatingRisk` → `storage-logistics.ts`, `grainNightShrinkLoss` → `drying.ts`, `aerateGrainLot` → `drying.ts:1228`). Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise. Persona params: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| M-42-3 | Medium | 2 | `binPrepSpoilageMultiplier` keys on `lastBinPrepYearIndex`/`Day` and `binBaited` only (`storage-logistics.ts:276-295`); the `BIN_PREP_EMPTY_FRACTION=0.02` threshold is enforced only in `tools/registry/storage.ts:440`, so a non-registry writer could stamp a fresh multiplier on a partly filled bin. | src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier:276; src/farmbench/tools/registry/storage.ts#prepBin:440 | source-verified | Check structure occupancy inside `binPrepSpoilageMultiplier` or the engine prep writer before stamping the record. | Prepping an empty bin grants the multiplier; prepping a full bin is refused. | A partly filled bin cannot be re-prepped for a fresh multiplier. |
| L-42-4 | Low | 3 | `binMixingDecision` computes only moisture spread (`storage-logistics.ts:743-771`); catalog handling-class compatibility is not part of the gate even though `market-system.ts:411` reads `handlingClass === 'oilseed'` for heating. | src/farmbench/engine/storage-logistics.ts#binMixingDecision:743 / #binMixingSpreadPct | source-verified | Include catalog handling class in `binMixingDecision` compatibility. | Mixing incompatible handling classes is refused or priced. | Compatible lots of different moisture still price spread. |
| E-42-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; the published reference belongs to the scripted driver. | committed-artifact / source-only | committed-artifact | Authorize a fixed-seed 365-day persona probe recording `seed`, `rulesetId`, opening scenario and horizon; compare conditioned vs neglected storage NAV. | Conditioning yields higher persona NAV than neglect. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **H-42-1 — FIXED (source-verified).** Whole-tree grep shows a single caller of `aerateGrainLot` (`storage.ts#aerateStorage:984`), which passes `AERATION_FAN_COST_CENTS_PER_HOUR` (`:991`). The engine helper still accepts a rate parameter but no live caller supplies a caller-controlled value.
- **M-42-2 — FIXED (source-verified).** `market-system.ts:411-435` prices `siloHeatingRisk` through `siloHeatingLossBu`, folded into the shared shrink ledger.
- **M-42-3 — STILL OPEN (source-verified).** Engine helper remains occupancy-blind.
- **L-42-4 — STILL OPEN (source-verified).** Moisture-only mixing gate.

## Now-fixed items (resolved since earlier audits, re-verified current)

- H-42-1 (caller-controlled aeration cost) and M-42-2 (heating shrink) — fixed and re-verified in current owners. **source-verified.**

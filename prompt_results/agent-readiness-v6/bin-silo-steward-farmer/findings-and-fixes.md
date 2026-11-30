# Findings and fixes — bin-and-silo steward farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### M-42-3 — Medium — `binPrepSpoilageMultiplier` keys on `lastBinPrepYearIndex`/`Day` and `binBaited` only (`storage-logistics

**Finding (source-verified).** `binPrepSpoilageMultiplier` keys on `lastBinPrepYearIndex`/`Day` and `binBaited` only (`storage-logistics.ts:276-311`); `BIN_PREP_EMPTY_FRACTION=0.02` (`:263`) is enforced only in `tools/registry/storage.ts:443-455`, so a non-registry writer could stamp a fresh multiplier on a partly filled bin. Applies to stage(s) 2.

**Fix.** Check structure occupancy inside `binPrepSpoilageMultiplier` or the engine prep writer before stamping the record.

**Positive regression scenario (proposed).** Prepping an empty bin grants the multiplier; prepping a full bin is refused.

**Negative regression scenario (proposed).** A partly filled bin cannot be re-prepped for a fresh multiplier.

### L-42-4 — Low — `binMixingDecision` computes only moisture spread (`storage-logistics

**Finding (source-verified).** `binMixingDecision` computes only moisture spread (`storage-logistics.ts:743`); catalog handling-class compatibility is not part of the gate even though `handlingClass === 'oilseed'` is read for heating at `:654` and `market-system.ts:411`. Applies to stage(s) 3.

**Fix.** Include catalog handling class in `binMixingDecision` compatibility.

**Positive regression scenario (proposed).** Mixing incompatible handling classes is refused or priced.

**Negative regression scenario (proposed).** Compatible lots of different moisture still price spread.

### E-42-1 — Economic — No fixed-seed persona run; committed reference belongs to the scripted driver

**Finding (source-verified).** No fixed-seed persona run; committed reference belongs to the scripted driver. Applies to stage(s) 7.

**Fix.** Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare conditioned vs neglected storage NAV.

**Positive regression scenario (proposed).** Conditioning yields higher persona NAV than neglect.

**Negative regression scenario (proposed).** Seed-1 reference loss is not attributed to this persona.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **H-42-1 — caller-controlled aeration cost — resolved (source-verified).** Closed by: tools/registry/storage.ts#aerateStorage (single caller of engine/drying.ts#aerateGrainLot; rule-owned fan cost, no caller-supplied rate).
- **M-42-2 — heating shrink — resolved (source-verified).** Closed by: engine/market-system.ts#siloHeatingLossBu (siloHeatingRisk folded into the shared shrink ledger).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/drying.ts#MAX_DRYING_AIR_TEMP_C`, `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR`, `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop`. Changed files: `src/farmbench/engine/drying.ts`, `src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/infrastructure-assets.ts`, `src/farmbench/tools/registry/observability.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

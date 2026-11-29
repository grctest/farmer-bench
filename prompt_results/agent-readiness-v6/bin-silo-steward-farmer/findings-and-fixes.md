# Findings and fixes — bin-and-silo steward farmer (re-run 2026-11-29)

**Current source HEAD `b170effb`.** `storage.ts`, `storage-logistics.ts`, `drying.ts`, `market-system.ts` and `infrastructure-assets.ts` re-opened in current owners; every prior finding re-verified. Regression scenarios **proposed, not executed**. Evidence **source-verified** unless labelled. Persona: seed `--seed 1` (not executed), `standard`, default opening, 365 days.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| M-42-3 | Medium | 2 | `binPrepSpoilageMultiplier` keys on `lastBinPrepYearIndex`/`Day` and `binBaited` only (`storage-logistics.ts:276-311`); `BIN_PREP_EMPTY_FRACTION=0.02` (`:263`) is enforced only in `tools/registry/storage.ts:443-455`, so a non-registry writer could stamp a fresh multiplier on a partly filled bin. | src/farmbench/engine/storage-logistics.ts#binPrepSpoilageMultiplier:276; src/farmbench/tools/registry/storage.ts#prepBin:410 | source-verified | Check structure occupancy inside `binPrepSpoilageMultiplier` or the engine prep writer before stamping the record. | Prepping an empty bin grants the multiplier; prepping a full bin is refused. | A partly filled bin cannot be re-prepped for a fresh multiplier. |
| L-42-4 | Low | 3 | `binMixingDecision` computes only moisture spread (`storage-logistics.ts:743`); catalog handling-class compatibility is not part of the gate even though `handlingClass === 'oilseed'` is read for heating at `:654` and `market-system.ts:411`. | src/farmbench/engine/storage-logistics.ts#binMixingDecision:743 / #binMixingSpreadPct:824 | source-verified | Include catalog handling class in `binMixingDecision` compatibility. | Mixing incompatible handling classes is refused or priced. | Compatible lots of different moisture still price spread. |
| E-42-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; committed reference belongs to the scripted driver. | `docs/reference/scripted-year-baseline.json` (committed-artifact) | committed-artifact / source-only | Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare conditioned vs neglected storage NAV. | Conditioning yields higher persona NAV than neglect. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **H-42-1 — FIXED (source-verified).** Whole-tree search shows one caller of `aerateGrainLot` (`storage.ts:989`), which passes the rule-owned fan cost; the engine rate parameter has no live caller-supplied value.
- **M-42-2 — FIXED (source-verified).** `market-system.ts:411-435` prices `siloHeatingRisk` through `siloHeatingLossBu`, folded into the shared shrink ledger.
- **M-42-3 — STILL OPEN (source-verified).** Engine helper remains occupancy-blind.
- **L-42-4 — STILL OPEN (source-verified).** Moisture-only mixing gate.

## Now-fixed items
H-42-1 (caller-controlled aeration cost) and M-42-2 (heating shrink). **source-verified.**

## Not re-probed
No dispatcher run, `bun test`, check chain, script or live provider was executed; no runtime success or persona profitability claimed.

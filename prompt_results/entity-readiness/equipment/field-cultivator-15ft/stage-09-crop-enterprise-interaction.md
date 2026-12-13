# Stage 9: Interaction with the crop enterprise it serves

Verdict: **Functional**, with one nuance: a timed "weed flush" is modeled as a
direct seedbank reduction, not a flush-then-kill cycle.

Trace: `till` order completes → `applyFieldOperationCompletion`
(`src/farmbench/engine/crop-operations.ts:1585`) → till branch `1823-2025` →
persisted `seedbedPrepared`/`seedbedQuality`/`weedSeedbank`/`residueKgHa`/
`compaction` → later `plant_field` reads the seedbed through
`plantingSeedbedFactor` (`src/farmbench/engine/crop-interventions.ts`) and
`SEEDEBED_ESTABLISHMENT_BONUS_PCT`.

## Evidence matrix

| Claim | Source evidence | Observed | Class |
|---|---|---|---|
| Cultivate-to-field loop is not record-only | `crop-operations.ts:1878-2025` | Seedbed stamp, residue, compaction, weed seedbank, organic matter, P stratification written | source-verified |
| Timed weed flush changes weed pressure | `tillWeedMultiplier` `1580-1583`; `weedSeedbank` write `1871, 2002` | The pass lowers the seedbank 0.6–0.97×; no germination-flush uplift exists |
| Later planting sees the prepared seedbed | `plantingSeedbedFactor` `src/farmbench/engine/crop-interventions.ts`; `crop-operations.ts:1888-1895` stamps `seedbedPrepared` with a same-year index; 0.08 bonus only on a same-year prepared seedbed | Yes | source-verified |
| No-till field refuses till | `tillage-policy.ts:81-110`; `registry-work-orders.ts:531-541` | `TILLAGE_SYSTEM_CONFLICT` | source-verified |
| Condition 60 slower than 90 | `machineWorkRateFactor` `machinery.ts:427-434`; `scheduler/index.ts:1103-1106` | ≈0.867 vs 1.0; also raises residue retention/compaction retention | source-verified |

## Findings

- **WEED-FLUSH-NUANCE** (Low): the brief describes a weed flush; source directly
  reduces the seedbank on the pass. There is no post-pass germination increase,
  so a "flush before planting" strategy is not distinguishable from any other
  till timing except through the seedbed stamp. Fix: document, or model a flush
  (raise germinable weeds then kill on the next pass). Positive: a flush pass
  raises emerged pressure. Negative: a second pass removes it.

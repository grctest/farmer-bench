# Stage 09 — Harvest execution and quality grading (barley)

**Stage question:** Does a real barley harvest require a matched header and calibrated combine, apply losses, persist integer bushels at 48 lb/bu, enforce the 15% severe gate, and grade `malting` only when protein 9–12.5%, moisture ≤13.5%, germination ≥95% and cumulative quality ≥0.75?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|------|---------|----------------|-------|
| Exposed | ✔ | source-verified | Harvest and machine-configure tools registered. |
| Reachable | ✔ | source-verified | Mature stand, combine, header. |
| Executed | ✔ | source-verified | Completion calls `harvestToInventory`. |
| Effective | ✘ | source-verified | Malting is graded on **field** moisture >13.5% and the `feed` grade is persisted before drying (B-01). |
| Observable & recoverable | ✔ | source-verified | Rollback/refusal paths shared. |
| Settled & durable | ✔ | source-verified | Lot persists with grade/protein/germination/DON. |
| Repeatable & economical | ? | not re-probed | No runtime. |

## Trace

`harvest_crop` → `applyCropWorkOrderCompletion` (`crop-completion-harvest.ts`) → `combineLossFromSettings` (`harvest.ts:355`) → `headerMismatchOutcome` (`:454`) → malting block `:749-798` → `maltingBarleyQuality` (`crop-quality.ts:1888`) → `harvestToInventory` (`harvest.ts:811`) → `worstGrade` (`grade-discounts.ts:91`) → lot.

## Evidence matrix

| Claim | Exact file:line / symbol | Evidence class | Verdict |
|-------|--------------------------|----------------|---------|
| Malting band 9–12.5% | `src/farmbench/engine/crop-quality.ts:1862` `MALTING_PROTEIN_BAND_PCT` | source-verified | Present |
| Malting quality gate | `src/farmbench/engine/crop-quality.ts:1888` `maltingBarleyQuality` | source-verified | Present |
| Protein from N | `src/farmbench/engine/crop-nutrients.ts:132` | source-verified | Present |
| Malting evaluated at harvest | `src/farmbench/engine/crop-completion-harvest.ts:773-783` | source-verified | Present |
| Moisture passed is field moisture | `crop-completion-harvest.ts:775` (`moisturePct: harvestMoisturePct ?? 12`) | source-verified | **Defect** |
| Grade is worst of malting/others | `crop-completion-harvest.ts:1337-1355` + `grade-discounts.ts:91` `worstGrade` | source-verified | Feed wins over malting |
| Germination from seed lot | `crop-completion-harvest.ts:755` `resolvedSeedGerminationPct`; `crop-completion.ts:380` | source-verified | **Defect** |
| 48 lb/bu grade band | `crop-quality.ts:2698` `grainTestWeightBand` | source-verified | Present |
| 15% severe gate | `elevator.ts:456` `assertLotSaleable` | source-verified | At sale |

## Source-verified specifics

- `maltingBarleyQuality` returns `grade: 'feed'` whenever `moisturePct > 13.5`, with reason "moisture above malting storage limit". The harvest caller passes the field moisture (`harvestMoisturePct`), which the catalog says is typically 16–20%. `worstGrade` then picks `feed` (discount 0.12) over `malting` (0).
- `grainGradeAfterDrying` only upgrades the literal `'high moisture'` grade; it never converts `feed` back to `malting`. So the malting grade is unrecoverable after drying.
- Germination comes from `resolvedSeedGerminationPct(harvestSeedLot, clock)`, i.e. the planted seed's germination and storage age, not the harvested grain's.

## Gaps

- **B-01 (High):** grade malting on the post-drying/stored moisture (or defer the malting decision to sale), not field moisture.
- **B-02 (Medium):** derive malting germination from harvested-grain state (sprout damage, DON, storage), not seed-lot germination.
- The documented plan spec 11.5–13.5% conflicts with the source 9–12.5% (`MALTING_PROTEIN_BAND_PCT`); the source contract is authoritative and the plan is stale.

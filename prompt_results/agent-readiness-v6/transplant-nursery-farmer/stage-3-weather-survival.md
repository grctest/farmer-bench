# Stage 3 — Weather survival (health reaches stand population and quality)

**Stage verdict: partially functional.** The prior blocker (`F102-01`) is resolved: batch health is live, drifts nightly from nursery disease pressure, and multiplies stand population at settlement. Two gaps remain: a zero-health batch is still plantable and the night-cold factor is bounded 0.9–1.0 (`F102-02`, **Low**, still open), plus two exported authorities have no live caller (`F102-05`, `F102-06`, **Low**).

Recorded frame as in [`README.md`](README.md). All claims **source-verified** unless marked **historical**.

## Complete trace

| Gate | Current reality | Source symbol | Evidence class |
|---|---|---|---|
| Exposed | No standalone public weather tool and **no public-engine barrel re-export** for transplant helpers (checked `src/farmbench/public/*`); the factor is provider-visible through `get_observation` (`transplantView.batches[].expectedEstablishmentPct`, `nightWeatherFactor`, `windowForecast`) and `get_greenhouse_status` (`transplantBatches[].healthPct`). `transplantWeatherFactor`/`transplantEstablishmentPreview` are module-level exports of `src/farmbench/engine/transplants.ts` but are not re-exported by `src/farmbench/public/engine*.ts`. | `src/farmbench/engine/observe-views.ts#buildObservation` (~5899–6029); `src/farmbench/tools/registry/greenhouse.ts`; `src/farmbench/public/engine*.ts` (grep: no match) | source-verified |
| Reachable | Batch health starts at 100 (`raiseTransplants` `resolvedHealthPct`, default 100; validated 0..100). It is published on the batch card and greenhouse status, and the hand-off card shows night-by-night estimates derived from the **same** preview the settlement banks. | `src/farmbench/engine/transplants.ts#raiseTransplants`, `#transplantEstablishmentPreview`, `#transplantNightForecast` | source-verified |
| Executed (Night) | `advanceTransplantNight` runs in the real Night pass `runNightDomainPasses` immediately after `advanceGreenhouseNight`. Per batch: `diseasePressure = max(0, greenhouseDiseaseFactorForDay(...) − 1)`; loss `= pressure × 1.5` health/night; otherwise recovery `+0.25`/night; health clamped 0..100. | `src/farmbench/engine/labor-system.ts#runNightDomainPasses` (~544–546); `src/farmbench/engine/transplants.ts#advanceTransplantNight`; `#greenhouse-climate.ts#greenhouseDiseaseFactorForDay` | source-verified |
| Executed (hand-off) | `useTransplantBatch` computes `effectiveFactor = healthFactor × weatherFactor` where `healthFactor = health/100` and `weatherFactor = weatherFactorForNightMin(seeded tMinC)`; it banks `transplantHealthPct = effectiveFactor × 100` and scales `transplantBonusPct` by `effectiveFactor`. | `#useTransplantBatch` (~473–498); `#transplantEstablishmentPreview` | source-verified |
| Effective | Whole-field: `#applyPlantCompletion` multiplies `planterPopulationFactor` by `(field.transplantHealthPct ?? 100)/100`, so health reaches `yieldPopulationFactor` → `yieldPotential` → graded lot value and `establishmentBonusPct`. Zoned: `crop-zone-commit.ts` reads `effectData.transplantHealthFactor`/`transplantBonusPct` written by `plant_transplants`. A zero-health batch would therefore establish a zero-value crop rather than a full-value one. | `src/farmbench/engine/crop-completion.ts` (~942–954, 1015–1019); `src/farmbench/engine/crop-zone-commit.ts` (~837–857) | source-verified |
| Observable/recoverable | `transplantAlerts` raises high severity below 60% health, medium below 90%, with `enablingTool: 'manage_greenhouse action=climate'` when not ready or `plant_transplants` when ready. Frost at hand-off is a separate seeded gate (`frostPlantingGate`) requiring `frostOverride` and can set `frostStandFailed` in `effectData`. | `src/farmbench/engine/transplants.ts#transplantAlerts` (~558–613); `registry-work-order-planting.ts#plantingFrostAssessment` | source-verified |
| Settled/durable | Health is persisted on the batch (`healthPct`) and validated by `assertStateInvariants`; one-shot field markers are cleared at plant settlement; the work-order snapshot preserves health at hand-off. | `invariants-extra.ts` (~189–192); `#applyPlantCompletion` (~1226–1248) | source-verified |

## Evidence matrix

| Claim | Evidence class | Source | Verdict |
|---|---|---|---|
| Night health drift has a live caller | source-verified | `labor-system.ts#runNightDomainPasses` | Pass |
| Health reaches stand population | source-verified | `crop-completion.ts#applyPlantCompletion` | Pass — `F102-01` resolved |
| Zoned path carries the same effect | source-verified | `crop-zone-commit.ts` + `plant_transplants` effectData write | Pass |
| Zero-health batch is rejected | source-verified | `#useTransplantBatch` has no health guard | **FAIL — `F102-02`** |
| Cold night can kill a batch via `weatherFactorForNightMin` | source-verified | `weatherFactorForNightMin` returns 0.9 / 0.95 / 1 | **FAIL — `F102-02`** |
| `transplantWeatherFactor` has a live caller | source-verified | repo-wide grep: definition only | **FAIL — `F102-05`** (logic lives in private `weatherFactorForNightMin`) |
| `zoneStandPlanterParity` has a live caller | source-verified | repo-wide grep: definition only | **FAIL — `F102-06`** (adjacent, generic) |
| Frost killing is possible at hand-off | source-verified | `#plantingFrostAssessment` + `frostStandFailed` | Pass (separate channel; does not cure `F102-02`) |

## Resolved since prior audit

- `F102-01` (prior High, "weather factor only scales a ≤2.5% bonus and no health field, so a frost-killed plug can establish full value") is **resolved**. The health field exists, is advanced nightly, and is banked into stand population. The stale `frontend_reports/102-transplant-nursery-farmer/report.md` claim is **historical** only.

## Findings touching this stage

- `F102-02` (**Low**, still open): no zero-health rejection at `useTransplantBatch`; `weatherFactorForNightMin` spans 0.9–1.0. Confirmed at current symbol owner.
- `F102-05` (**Low**): `transplantWeatherFactor` exported with no live caller; settlement/preview use the private `weatherFactorForNightMin`.
- `F102-06` (**Low**, adjacent/generic): `zoneStandPlanterParity` exported with no live caller, so zoned stand/planter parity is not enforced. Not introduced by this strategy; reported for completeness because the prompt names it as relevant.

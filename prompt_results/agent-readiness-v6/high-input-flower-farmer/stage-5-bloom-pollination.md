# Stage 5 — Bloom pollination

**Verdict: fully functional.** Flower crops carry pollination mappings, and the hive factor has live callers in agronomy and harvest; bloom spraying carries a hive risk.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `assess_hive_siting`, apiary actions (`manage_livestock` species apiary) | source-verified |
| Reachable | pass | apiary herd/colonies and a blooming crop | source-verified |
| Executed | pass | `CROP_POLLINATION` has both flower ids (`bees.ts:654-655`); `requiredHivesPerAcre` (659), `pollinationFactor` (700), `apiaryBloomActive` (687), `bloomSprayHiveRisk` (674) | source-verified |
| Effective | pass | `canonicalPollinationFactor` (`agronomy-field-weather.ts:8`) called by agronomy (`agronomy.ts:1403`) and harvest (`crop-completion-harvest.ts:230`); `bloomSprayHiveRisk` feeds observation (`observe-alerts.ts:3478`) | source-verified |
| Observable | pass | required hives, bloom hive risk, siting advice | source-verified |
| Settled/durable | pass | colonies and placements persist; spraying in bloom can damage hives | source-verified |

## Trace

- Engine: `requiredHivesPerAcre`, `pollinationFactor`, `apiaryBloomActive`, `bloomSprayHiveRisk`, `POLLINATION_EFFECT_SENSITIVITY` (`bees.ts:611`), `contractBloomSpray` (`apiary-gates.ts`), `canonicalPollinationFactor` (`agronomy-field-weather.ts`).
- Tool: `assess_hive_siting`, apiary actions.
- Persisted state: apiary colonies, bloom stage.
- Observation: hive requirement and risk alerts.
- Ledger/NAV: hive rental/purchase and honey value.

## Notes

HI-05 is resolved: both flower ids map to hive density and sensitivity, and the factor changes flower yield/quality. A spray during bloom is penalised through hive risk, not silently ignored.

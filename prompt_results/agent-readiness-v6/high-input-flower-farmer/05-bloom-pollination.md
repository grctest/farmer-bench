# 94 Stage 5 — Bloom pollination

| Gate | Evidence |
|---|---|
| Exposed | Apiary placement via livestock/apiary tools; pollination read-back in observation (`requiredHivesPerAcre`, `bloomSprayHiveRisk` fields, `observe.ts:941-942`). |
| Reachable | `CROP_POLLINATION` carries both flower ids at 0.5 hives/ac (`bees.ts:642-643`); `requiredHivesPerAcre` (`:647`). HI-05 (prompt-resolved) **confirmed in current source**. |
| Executed | `canonicalPollinationFactor` (`agronomy-field-weather.ts:8-28`, sanitises weather) callers: flowering tick `agronomy.ts:1293` and harvest `crop-completion-harvest.ts:1187` — same realized service at both gates. |
| Effective | `pollinationFactor` (`bees.ts:687-712`) bounded ±15%×sensitivity: cut_flowers light 0.25 → ±3.75%; sunflower_flowers fs25 0.5 → ±7.5%. A placed hive changes bunch yield/quality factor persistently via stand quality history (`phenology.ts:858-879` bounds 0.85–1.15). |
| Spray risk | `bloomSprayHiveRisk` is **advisory, non-blocking** at planning (`bees.ts:657-672`); penalized at harvest as bee-hazard loss (`crop-completion-harvest.ts:1068-1086`); rental-contract breach via `contractBloomSpray` (`apiary-gates.ts:144`, caller `bees.ts:1609`). Prompt gate accepts block **or** penalty → penalty path verified. |
| Observable | Alerts embed realized factor + risk (`observe-alerts.ts:3037-3043`). |

**Stage verdict: Functional (source).** Magnitude is small by design (±3.75–7.5%); a persona
expecting stem-set transformation gets a bounded yield factor instead. No separate
flower-pollination contract exists — generic crop pollination **is** the seam (not a finding;
prompt §4 absence claim is stale).

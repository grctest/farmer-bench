# Stage 3 — Weather survival

## Scope

`transplantWeatherFactor` and batch health reach stand population and quality; a weather-killed plug cannot become a full-value crop.

## Verdict

**Partial (Medium/`source-verified`)** — batch health does reach stand population, and the weather factor is multiplied into the same hand-off factor. But the weather factor is bounded to `0.9..1.0`, so no weather event can kill or fail a batch; the only route to poor survival is greenhouse humidity disease pressure, and a zero-health batch has no pre-hand-off rejection (see F102-02). On the default zoned field, the hand-off currently fails before completion anyway (F102-03).

## Evidence matrix

| Gate | Evidence |
|---|---|
| Weather authority | `weatherFactorForNightMin` (`transplants.ts:343-347`): `<= 0 °C → 0.9`, `<= 5 °C → 0.95`, otherwise `1.0`. `transplantWeatherFactor` (`:350-358`) exports it over `weatherForRunDay`. `transplantEstablishmentPreview` (`:369-384`) returns `{healthFactor, weatherFactor, effectiveFactor, nightMinC}` and uses the same private helper. `transplantNightForecast` (`:405-438`) projects up to 7 nights across a year boundary. |
| Hand-off banking | `useTransplantBatch` (`:474-493`) computes `effectiveHealthFactor = preview.effectiveFactor`; sets `field.transplantBonusPct = establishmentBonusPct * effectiveHealthFactor`; sets `field.transplantHealthPct = effectiveHealthFactor * 100` unless exactly 1. |
| Nightly health update | `advanceTransplantNight` (`:512-553`): requires `field.greenhouseClimate`; reads `greenhouseDiseaseFactorForDay(seed, day, climate) - 1`; disease pressure subtracts up to `1.0 * 1.5 = 1.5` health points/night; otherwise recovers `+0.25` points/night, clamped 0..100. Caller: `runNightDomainPasses` in `labor-system.ts:577` (after `advanceGreenhouseNight` at `:576`). Health is persisted on the batch and bounded by `invariants-extra.ts:207-211`. |
| Reach into stand population | Whole-field: `applyPlantCompletion` (`crop-completion.ts:943-956`) multiplies `planterPopulationFactor` by `(field.transplantHealthPct ?? 100) / 100`; the resulting `populationFactor` drives `yieldPopulationFactor` and `yieldPotential`. Zoned: `applyZoneDECommit` (`crop-zone-commit.ts:1201-1212`) multiplies `effectData.populationFactor` by `transplantHealthFactor`, then `plantZone` uses it in `populationResponse`/`yieldPotential`. |
| Reach into quality / bonus | Zoned bonus: `effectiveSeedQuality = seedQuality * (1 + transplantBonusPct / 100)` (`crop-zone-commit.ts:1218-1222`) — 100x under-scaled because `transplantBonusPct` is a fraction (F102-04). Whole-field bonus applies `(1 + establishmentBonus)` (`crop-completion.ts:1052-1066`), correct. |
| Kill / failure | No weather kill path exists. `weatherFactorForNightMin` floors at 0.9. Frost/hail kill gates apply to an established stand later, not to the plug batch. A zero-health batch is not rejected by `useTransplantBatch`; at completion `populationFactor` becomes 0 (whole-field invariant `> 0`, zoned floor `>= 0.2`), producing a generic invariant/commit failure instead of a specific transplant code. |
| Observation | `transplants` slice publishes per-batch `healthPct`, `nightMinC`, `nightWeatherFactor`, `expectedEstablishmentPct`, `windowForecast[*].weatherFactor/expectedEstablishmentPct`, and `frostGated` (`observe-views.ts:8693-8802`). |
| Ledger / NAV | Health/weather only affect yield potential at completion; no separate posting. | 

## Gate checklist

| Gate | Result |
|---|---|
| Exposed | Pass (health is on batch state, published in the transplant slice and greenhouse status) |
| Reachable | Pass (disease pressure needs `manage_greenhouse` climate enabled; otherwise health is static/full) |
| Executed | Pass (`advanceTransplantNight` runs in the shared night pass) |
| Effective | Partial: health does reduce population; weather only discounts 0–10% and cannot kill; zero health is not rejected pre-hand-off |
| Observable and recoverable | Pass on observability (health, nightly weather factor and forecast); fail on recovery from a zero-health batch (no specific rejection/enabling tool) |
| Settled and durable | Pass for the health value in state; irrelevant while F102-03 blocks completion on the default field |
| Repeatable | Partial — the same batch cannot be re-raised; survival never reaches a failed-stand state from weather |

## Findings touching this stage

- F102-02 (Low, still open): no zero-health rejection; weather factor can never kill.
- F102-04 (Medium): zoned transplant bonus scaling.
- F102-11 (Low): duplicate `transplantWeatherFactor` helper.


## Post-remediation status (2026-12-31)

The findings touching this stage (F102-02 through F102-11) are implemented and verified; see `findings-and-fixes.md` → "Implementation status" for changed symbols and test evidence. The stage verdict above is preserved as the original pre-remediation snapshot.

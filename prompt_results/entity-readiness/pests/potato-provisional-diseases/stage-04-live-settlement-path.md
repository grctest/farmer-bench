# Stage 4 — Live settlement path

**Verdict: Not functional (entity-specific).** The named live helpers exist and
are called, but none of them changes persisted potato state on behalf of
`potato_pvy` or `potato_blackleg`. Potato quality and harvest settlement are
late-blight-specific; `sclerotiniaHarvestSettlement` is dry-bean/sunflower only;
`settledPestProfileId` is always `potato_late_blight`. (PP-02 High, PP-03 High.)

| Gate | Result | Basis (source-verified) |
|------|--------|-------------------------|
| E | pass | `advancePestPressure`, `diseaseInfectionPressure`, `sclerotiniaDiseasePressure`, `sclerotiniaHarvestSettlement` exported. |
| R | pass (generic) / fail (entity) | Called from `agronomy.ts:940`, `crop-zones.ts:1934`, `crop-completion-harvest.ts:328` respectively — but with non-provisional or non-potato profiles. |
| X | pass (generic) / fail (entity) | Agronomy runs each tick; harvest settlement runs on `harvest_crop` completion. |
| F | fail | No persisted PVY/blackleg pressure → quality → lot value chain. |
| O | partial | Blight pressure is visible (`harvestReport`, field status); no PVY/blackleg value is published as settlement input. |
| S | fail (entity) | `settledPestProfileId` always `potato_late_blight`; no per-profile pressure field persisted. |
| P | not re-probed | No fixed-seed season executed. |

## Evidence matrix

| Layer | Exact source symbol | Evidence class | Note |
|-------|---------------------|----------------|------|
| Daily advance caller | `agronomy.ts#pestPressureComponents` 889–997, call at 940 | source-verified | Profile-agnostic growth; profile only filters guild/stage/`pestDegreeDayShare`. |
| Infection caller | `crop-zones.ts:1913-1946` | source-verified | `profileForCropState` without `includeProvisional`; no profile at emergence → `infectionPressure = 0`. |
| Quality mutation | `agronomy.ts#fieldPestQuality` 1021–1108; Night stamp 1541–1570, 1663–1678, 2067–2078 | source-verified | Floor from settled profile (late blight); `cropQuality.blightPressure` from `potatoBlightPressure`. |
| Sclerotinia path | `crop-completion-harvest.ts#sclerotiniaHarvestSettlement` 290–352, hard-coded `dry_bean_sclerotinia` at 328–332 | source-verified | Reachable only for `dry_bean`/`sunflower` at 1214–1223; not applicable to potato. |
| Potato disease branch | `crop-completion-harvest.ts:1165-1188` | source-verified | `potatoBlightPressure` → `potatoBlightProtectantWindow` → `potatoBlightTimingAdjustment`; `diseasePressure = blightPressure`. |
| Settlement stamp | `crop-completion-harvest.ts:1348-1398, 1580` | source-verified | `settlementProfile` resolves to late blight; `pestEconomics` stamped on lot; `pestValueFactor = 1` for diseases. |
| Provenance note | `pests.ts:442-444` | source-verified | "their grade effects need a dedicated persisted pressure channel and are not claimed." |

## Complete trace

- **`advancePestPressure` reaches state, but not for these profiles.** Called at
  `agronomy.ts:940` inside `pestPressureComponents`; its growth inputs
  (943–968) are day/field-seeded constants, not PVY/blackleg's DD/wetness bands.
  The resulting disease pressure feeds `fieldPestQuality` (1090–1107), whose
  floor is `pestQualityFloor(selectedProfile)` where `selectedProfile` is the
  settled profile passed at `agronomy.ts:1752` — late blight for potato
  (0.5 max loss, not 0.30/0.28).
- **`diseaseInfectionPressure` reaches `cropWeatherStress`, but not for these
  profiles.** `crop-zones.ts:1918-1924` resolves a disease profile via
  `profileForCropState` without `includeProvisional`. At `emergence` (the only
  PVY/blackleg-susceptible stage) late blight is filtered out and no profile
  survives, so `infectionPressure = 0` (1931–1933). At other stages late blight
  supplies the 10 h threshold and 320 DD.
- **`sclerotiniaDiseasePressure` / `sclerotiniaHarvestSettlement` do not apply.**
  Both are bound to `PEST_PROFILES['dry_bean_sclerotinia']`
  (`pests.ts:680`, `crop-completion-harvest.ts:332`) and the harvest branch is
  gated `crop.id === 'dry_bean' || crop.id === 'sunflower'` (1214).
- **Harvest settlement:** the potato branch (1165–1188) uses
  `blightPressure` from `field.cropQuality?.blightPressure`
  (`crop-completion-harvest.ts:1106-1119`), which is stamped by
  `potatoBlightPressure` in agronomy (1541–1552, 1567–1570). This is a genuine
  live persisted-pressure channel — but for late blight only. PVY/blackleg have
  no equivalent.
- **Economics:** `pestSettlementEconomics` is called at 1392 with
  `settlementProfile` = late blight. Even if a provisional profile were forced,
  `pestValueFactor` is short-circuited to 1 for `kind === 'disease'` (1358–1366),
  and the `pestEconomics` object is only attached to the lot (1580).
- **Scheduler/Night:** resistance/quality/resistance stamps occur at
  `phase === 'night'` (`agronomy.ts:1564-1570`, 2067–2078); harvest settlement
  fires on work-order completion. Runtime execution was not re-probed.

## Findings

- PP-02 (High) — add a persisted per-profile pressure channel.
- PP-03 (High) — add a disease settlement branch that consumes it.

See [findings-and-fixes.md](findings-and-fixes.md#findings-and-fixes) for exact
fixes and regressions. Runtime behaviour was not re-probed; no dispatcher probe.

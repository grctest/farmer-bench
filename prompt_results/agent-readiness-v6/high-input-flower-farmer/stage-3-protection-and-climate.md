# Stage 3 — Protection and climate (source-verified)

Control: seed **1** recorded (not executed), ruleset **`standard`**, scenario **`standard`**, canonical `buildStartingState`, 365 days / 1460 ticks; runtime **not runtime-probed**.

Protected structures and nightly climate are capital/NAV-bearing and settle energy once.

| Claim | Public tool / source symbol | Evidence class | Status |
|---|---|---|---|
| structure build + NAV record | `engine/protected-cultivation.ts#buildProtectedStructure`; `infrastructure-assets.ts` asset kind `flower_cooler`/structure | source-verified | supported |
| frost buffer | `engine/protected-cultivation.ts#frostBufferC` | source-verified | supported |
| night advancement / energy | `advanceProtectedNight`, `advanceGreenhouseNight`, ledger energy postings | source-verified | supported |
| climate vent/heat/closed | `engine/greenhouse-climate.ts#enableGreenhouseClimate`, `tools/registry/greenhouse.ts#greenhouseToolEntries` | source-verified | supported |
| humidity drift / disease | `engine/greenhouse-climate.ts#greenhouseDiseaseFactor` | source-verified | supported |
| invariants | `invariants-extra.ts#assertGreenhouseState` | source-verified | supported |
| flower heat calibration | `floweringHeatGroup`/`FLOWERING_HEAT_RULES` lack flower branch | source-verified | **AUD-02 (open)** |

**Trace:** `build_protected_structure` / `manage_greenhouse` → invokeTool → engine mutation → Night energy/condition settlement → observation → NAV structures bucket → invariants. Paid climate inputs reach flower grade through generic quality weights only (AUD-02).

**Verdict: supported, with AUD-02 carried.** Economics/payback not verifiable from source.

## Renewal (current source)

Renewed 2026-11-30: AUD-02 open — paid climate inputs reach grade only generically. Current symbols: `CROP_POLLINATION`, `requiredHivesPerAcre`, `canonicalPollinationFactor`, `bloomSprayHiveRisk`, `contractBloomSpray`. Historical stage analysis above is retained.

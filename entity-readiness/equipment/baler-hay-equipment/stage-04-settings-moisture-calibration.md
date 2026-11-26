# Stage 4 — Settings, moisture and calibration

Scope: alfalfa cut moisture, dry-down gate, wet-bale combustion risk, bale density/size settings, calibration seam. Seed/ruleset/horizon: fixed seed not executed; `standard`; 365 days. Runtime **not re-probed**.

## Verdict

- Overall stage verdict: **Partially functional** (source-verified).
- Technical support: a real moisture gate exists on the `manage_forage bale_forage` path, but the advertised spontaneous-combustion consequence, persisted bale settings and a baler calibration kind are absent.
- Economic result: wet bales are docked at creation (0.75 value, 0.5 salvage) and by nightly spoilage, but there is no combustion loss; profitability not verifiable.

## Evidence matrix

| Claim | Evidence class | Source / artifact | Result |
|---|---|---|---|
| Bale work order reads actual forage moisture, not caller label | source-verified | `baleForage` reads `windrow.moisturePct` `engine/forage.ts:459-484`; `manage_forage` schedule passes only `cropId`/`storageId` (`tools/registry-work-order-forage.ts:48-66`) | pass |
| Cut at 20–30% → must reach 15–18% before baling | committed-artifact intent vs source | prompt §3.4; `beginForageCut` seeds 55–88% (`forage.ts:263-265`) and `targetMoisturePct: 18` (`forage.ts:29-36`) | **partial**: single 18% ceiling, no 15–18% band or 20–30% cut band (BALER-015) |
| Wet baling raises spontaneous-combustion risk with Night consequence | committed-artifact intent vs source | repository-wide search for `combust`/`spontaneous`/bale fire: **no matches**; `advanceForageNight` only spoils at 1.6× above 22% (`forage.ts:368-392`) | **fail** (BALER-003) |
| Bale density/size settings persist on lot | committed-artifact intent vs source | `ForageLotRecord` `forage.ts:135-150` has no density/size field; `storageQuality` `:540-554` carries curing/storability only | **fail** (BALER-009) |
| `CALIBRATION_KINDS`/`applyCalibrationConsequences` provide a live baler seam | committed-artifact intent vs source | `CALIBRATION_KINDS = ['planter','sprayer','combine','tyres']` `engine/calibration.ts:35-42`; `applyCalibrationConsequences` handles only spray/plant/tyres `machinery-system.ts:620-715` | **fail** (BALER-009) |
| Calibration intervals 365/180/365/365 | source-verified | `CALIBRATION_INTERVAL_DAYS` `calibration.ts:56-62` | pass (no baler row) |

## Full trace

- **Public tool/action + exact schema** — `manage_forage action=schedule operation=bale_forage` `tools/registry-work-order-forage.ts:43-67` (keys `operation`, `cropId`, `storageId`, `fieldId` in fallback schema); `manage_forage action=status` exposes `targetMoisturePct` and `cureAdvice` (`:109-125`); `calibrate_equipment` `tools/registry/machinery-logistics.ts:41-179` accepts `kind` restricted to `CALIBRATION_KINDS` (`:76-90`) [source-verified].
- **Registration / availability predicate** — `manage_forage` domain `field_work`, phase `M/A/E`; `calibrate_equipment` domain `machinery`, phase `M/A/E`; no baler-specific calibration registration [source-verified].
- **Handler** — `applyForageWorkOrderCompletion` `engine/forage.ts:598-661` routes `bale_forage` to `baleForage` with `order.acres` and the persisted `storageId`; failed bale emits `FORAGE_BALE_BLOCKED` notice but leaves windrow intact (`:650-659`) [source-verified].
- **Engine mutation** — `baleForage` computes `qualityFactor`, `moistureFactor` (0.75 when above target), `salvageFactor` (0.5 when rainHits>=2 or quality<=60), mints `hay` inventory lot plus provenance lot (`forage.ts:471-560`); wet lots spoil 1.6× at Night (`forage.ts:368-392`) [source-verified]. No combustion state field, no fire RNG stream, no fire notice [source-verified].
- **Scheduler / Night caller** — `advanceForageNight` from shared Night pass `engine/labor-system.ts:597`; `applyCalibrationConsequences` from Night machinery pass `machinery-system.ts:297,620-715` [source-verified].
- **Persisted state + invariants** — `ForageFieldRecord`/`ForageLotRecord` `forage.ts:123-150`; `assertForageState` `state/invariants-extra.ts:1051-1079`; machine `calibrationDays` stamp `machinery-logistics.ts:143-149` [source-verified].
- **Observation / alert** — `manage_forage status` publishes `moisturePct`, `rainHits`, `cureAdvice`, `testedRfv` (`tools/registry-work-order-forage.ts:109-161`); `forageAlerts` (`forage.ts:768-815`) [source-verified]. No combustion alert exists [source-verified].
- **Ledger / NAV settlement** — baling pays storage cost to `storage`/`cash` (`forage.ts:513-520`); `sell_forage` uses catalog price × RFV (`tools/registry/markets.ts:501-522`), so the baling-time moisture dock is weak at sale (BALER-005); no combustion loss posting exists [source-verified].
- **Exact source symbols** — `FORAGE_CROPS`, `beginForageCut`, `advanceCuring`, `baleForage`, `advanceForageNight`, `forageBaleBlockedNotice` (`forage.ts:29-36,238-302,305-333,448-560,336-445,562-580`); `CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS` (`calibration.ts:35-42,56-62`); `applyCalibrationConsequences` (`machinery-system.ts:620-715`).
- **Evidence class** — [source-verified] code; [committed-artifact] prompt/design intent; runtime **not re-probed**.

## Gates

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | schedule/status/calibrate tools registered once [source-verified] |
| Reachable | Pass | moisture gate is state-derived; no hidden caller value for moisture |
| Executed | Partially | bale gate executes; calibration has no baler branch |
| Effective | Partially | moisture/quality affect lot and nightly spoilage; no combustion, no settings |
| Observable + recoverable | Pass | `FORAGE_BALE_BLOCKED` notice retains windrow for retry [source-verified] |
| Settled + durable | Partially | lots persist; combustion loss never settles |
| Repeatable + economical | Not verifiable | no fixed-seed run [source-verified] |

## Findings raised here

BALER-003 (Critical), BALER-005 (High), BALER-009 (Medium), BALER-015 (Low). See `findings-and-fixes.md`.

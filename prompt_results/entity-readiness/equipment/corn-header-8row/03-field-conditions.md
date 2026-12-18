# Stage 3 — Best and worst conditions (trafficability, mud, wetness, lodging, stone)

**Stage verdict: Partially functional** — the condition model is live (weather-wear, mud, lodging, stone, cold), but its inputs are generated weather at settlement rather than a persisted stand state (CH8-LOSS-INPUT, Medium).

Persona: seed `ch8-audit-seed-2026` (recorded, not executed), `standard`, 365-day horizon. Evidence class: **source-verified**; runtime behavior not re-probed.

## Evidence matrix

| Gate | Result | Evidence (file:symbol / lines) | Class |
|---|---|---|---|
| Best/worst conditions differ in outcome | Pass | `engine/machinery.ts#weatherWearMultiplier` (via `applyMachineWear` 265–295), `#breakdownHazard` conditionFactor (301–311), `engine/harvest.ts#combineLossFromSettings` lodging branch 396–403, `crop-completion-harvest.ts#rockIngestionOutcome` 1072–1079 | source-verified |
| Weather / trafficability reaches wear & fuel | Pass | `machinery-system.ts` 400–409 uses `terrainUplift`/`fuelUplift`; `applyMachineWear` 497/518 passes `weather`; mud stamps `mudWorkHours`/`weatherWearDeltaPct` 286–293 | source-verified |
| Lodging reaches combine loss | Pass | `crop-completion-harvest.ts` 1034–1053: `lodgingPercentFromWeather(...)` → `combineLossFromSettings({..., lodgingPct})`; `harvest.ts:396–403` adds `min(6, lodged × 0.08)` rotor loss | source-verified |
| Stone / rock reaches loss & downtime | Pass | `crop-completion-harvest.ts:1072–1079` `rockIngestionOutcome({ rockPresent: field.stoneLoad > 0, trapEngaged })`; `harvest.ts#rockIngestionOutcome` 516–527 → 25,000c + 2 days, `applyHarvestDowntime` 534 | source-verified |
| `buildObservation` warns before commitment | Pass | `observe-alerts.ts` 1635–1665 emits `crop:lodging` when lodging ≥ 30 with `enablingTool: get_field_status` and `advisoryOnly: true`; 1687–1695 emits `machine:mud` | source-verified |
| Wet ground / frozen ground gate work | Pass | `machinery-system.ts` 531–539 pauses orders on `frozen_ground`; `scheduler` trafficability/override gate (CHANGELOG environmental wave; `crop-operations` trafficability advisory) | source-verified |
| Loss input is persisted stand truth | **Fail (Medium)** | `lodgingPct` recomputed from `dailyWeather(seed, completedClock.day)` at settlement (1034–1043); no persisted stand-condition seam tying the observed alert to the charged loss | source-verified |

## End-to-end trace

1. **Public tool / schema.** Condition reads flow through `get_field_status`, `get_observation`, `get_machine_status` (read-only, phase `*`). No mutation tool sets a stand lodging/wetness value; the agent observes risk only. **Class:** source-verified.
2. **Registration / availability.** `tools/registry.ts#providerVisibleTools/#availableToolsForState`; observation tools read-only and available in all phases. **Class:** source-verified.
3. **Handler.** No handler writes a persisted condition; alerts are emitted by `engine/observe-alerts.ts#buildObservation` from `lodgingPercentFromWeather` and generated `todayWeather`. **Class:** source-verified.
4. **Engine mutation.** `machinery-system.ts` per-tick fleet pass mutates `condition`, `mudWorkHours`, `weatherWearDeltaPct`, `coldStartRiskPct` via `applyMachineWear`/`applyMachineColdExposure`; `withRecomputedResale` recomputes NAV in every condition write. **Class:** source-verified.
5. **Scheduler / Night caller.** `createMachinerySystem` runs on every phase; `applyMachineColdExposure` only at night (2577); `applyCombineLoss` at 666; paused orders on frozen ground at 531–539. **Class:** source-verified.
6. **Invariants.** `state/invariants.ts` finite-aware bounds on machine condition/resale and inventory quantity; mud/cold stamps are optional fields and do not break invariants. **Class:** source-verified.
7. **Observation / alert.** `crop:lodging`, `machine:mud`, `machine:cold_start`, `machine:condition_service` alerts published before commitment (1635–1711). **Class:** source-verified.
8. **Ledger / NAV.** Weather damage is condition/NAV via `withRecomputedResale`; no separate cash entry for wear; storm damage posts a write-down notice and the repair path posts cash (stage 7). **Class:** source-verified.

## Resolved since prior audit

- **"Lodging unobservable"**: resolved — `observe-alerts.ts` emits a pre-commit `crop:lodging` alert. The remaining gap is provenance (weather-derived vs persisted), not observability (CH8-LOSS-INPUT).

## Findings

- **CH8-LOSS-INPUT** (Medium, Open) — weather-derived loss input rather than persisted stand condition. Fix: stamp persisted `lodgingPct`/`wetnessPct` at Agronomy/Night booking and read them in `combineLossFromSettings` and the alert.

## Verdict rationale

The header genuinely performs differently in perfect and ruined conditions (wear, fuel, loss, breakdown all move), so it is not a cosmetic model. "Reachable/Executed/Effective/Observable" pass; "Effective from persisted truth" fails because the stand condition is regenerated at settlement. Partially functional. No runtime probe performed.

Back to the [pack index](README.md).

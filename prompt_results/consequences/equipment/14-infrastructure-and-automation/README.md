# Consequence audit — infrastructure and automation

## Scope

Durable infrastructure assets (`InfrastructureAssetState` rows in `INFRASTRUCTURE_ASSET_KINDS`: ditch, culvert, lane, field entrance, fence, gate, barn, silo, grain bin, well, pump, generator, flower cooler), automation controls (`AUTOMATION_ASSET_KINDS`), sensors (`SENSOR_CATALOG`) and energy sites. Crops, livestock, water, markets and finance are coupling paths. Asset ids are caller/persisted ids, not catalog machine ids.

## Run identity

| Field | Value |
|---|---|
| Seed | `1` (repeats `2`, `3`) |
| Ruleset | `standard` |
| Opening scenario | `buildStartingState` |
| Observability / detail | `full` / `herd` |
| Perturbation | `baseline` |
| Difficulty | `standard` |
| Stance | `pragmatist` |
| Horizon | 365 days (730 for year-boundary; `realism_v1` where zone/grid sensing matters) |

## Evidence classes

- **source-verified** — read in `src/farmbench` during this audit.
- **committed-artifact** — `lat.md/`, catalog or root docs.
- **runtime-probed** — none; runtime not re-probed.
- **historical** — no prior `prompt_results/` for this prompt existed.

## Verdict

- **Overall: Partially functional.**
- **Technical: Partially functional.** The infrastructure lifecycle is real and wired: Night failure/inspection (`advanceInfrastructureNight` called from `runNightAutomations`, `automation.ts:501`), condition-derived service derates persisted onto fields (`applyInfrastructureServiceDerates`, `infrastructure-service.ts:259`), field-access gating (`infrastructureFieldGate`, `:319`), pump gating shared by irrigation and stock water (`pumpDependentOrdersGate`, `infrastructure-assets.ts:2587`), persisted drainage runoff stamps (`stampDrainageRunoff` called at `:3247`), and cross-year overdue accounting (`infrastructureOverdueDays`, `:103`). The main gap is that livestock predation does not consume fence/gate failure (F14-1).
- **Economic: Partially functional.** Infrastructure NAV is carried and written down from condition (`infrastructureAssetNavCents`, `:353`), repair is priced, and diesel/power costs settle. Predation loss is valued, but a broken enclosure does not raise it (F14-1), so the economic consequence of a failed fence is understated relative to the design intent.

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (no material change; NEW-01 adds a predation-liveness defect but not a new verdict class).

Counts: confirmed 4 (F14-1..F14-4), corrected 1 (F14-3 scope), invalidated 0, new 1 (NEW-01: predation stops forever at the event cap). F14-1's proposed fix was improved because multiplying by a ≤1 service factor would have lowered risk on failure. Runtime not re-probed.

## Caveats

- No probe was run; failure draws and predation outcomes are source-derived.
- The audit brief `/tmp/opencode/audit-brief.md` was absent; this follows the prompt's own contract.
- Solar/wind/digester settlement was only partially traced; see `verification.md`.

# Stage 4 — Noisy fidelity

## Question

Does `noisy` perturb values only — never state, ids or counts — and is anything else injected into the view?

## Intended contract (docs)

`lat.md/providers.md#Fidelity and perturbation` says the perturbation profile "rewrites names and field labels while translating calls back" and that fidelity never touches canonical state. `lat.md/information-programs.md` frames information as "deliberately imperfect and priced: better fidelity costs money or labor," so a noisy view must remain a *view* of the same farm. `lat.md/tools.md#Observations` describes compact views, not fabricated records.

## What works

- **Values-only numeric perturbation is real and deterministic.** `transformFields` (`observability.ts:85-104`) changes only `soilWaterMm` (±8%), `soilTemperatureC` (±1) and `gddAccrued` (±3%); `transformHerds` (`:107-137`) changes only `healthPct` (±3) and `feedReserveKg` (±5%). All other field/herd properties are spread unchanged.
- **Ids and counts are untouched by `noisy`.** The `--seed 1` probe: `noisy field ids unchanged=true`, `herd ids unchanged=true`, `counts unchanged=true` (`fieldCount 1`, `workOrderCount 0`, `noticeCount 0` at both levels). `workOrderIds`, `workOrderCount`, `noticeCount` are not part of the noisy branch.
- **Canonical state is not mutated.** Probe §B: `raw state unchanged=true`, `obs unchanged=true`, `noisy deterministic=true`. The seed-1 opening example changed `soilWaterMm 140 → 148.57`, `soilTemperatureC 10 → 9.2`, while `id F-001`, `acres 40`, `trafficable true`, `soilNitrateKgHa 55`, `soilClass B` were identical.
- Session-only settlement is identical across levels (stage 7), so the noisy transform is genuinely a view-layer effect.

## What is broken or missing for an AI agent

- **A synthetic alert is injected with no canonical basis.** `ambiguousAlerts` (`observability.ts#ambiguousAlerts:150-165`) appends `observability:ambiguous-alert` ("Conflicting records: the last field report and sensor reading disagree; re-check before acting.") whenever `unitDraw(\`${baseKey}:ambiguity\`) < 0.5`. It is called unconditionally by `noisy` at line 187. The `--seed 1` probe over ticks 0–11 found injection at **ticks 3, 5 and 9 (3/12)** even though the canonical seed-1 opening observation has only `nutrient:status:F-001`. The record is advisory (`severity:'medium'`) and cannot trigger `src/farmbench/runner/phase-controller.ts#criticalAlertIds` 3-strike locks, but it can steer scouting/spend decisions. This is finding F5.
- **Noisy values also reach tool envelopes.** `dispatcher.ts#invokeTool:852` projects every read-tool result, so `ToolEnvelope.data` carries `soilWaterMm 25 → 25.43` and an `observability` metadata object in the synthetic probe (finding F6). An agent quoting `get_observation().fields[0].soilWaterMm` as evidence is quoting a fidelity-derived number.
- **The noisy note's advised verification is not directly available.** The note says "confirm with a scouting visit before irreversible actions," but `scoutingObservation` is itself a noisy report (`lat.md/precision-agronomy#Scouting`) and no `get_canonical_observation` tool exists (finding F7).

## Fix

1. Mark the synthetic alert with `source:'observability'`, exclude it from alert-count invariants, or replace it with a note under `observability.notes` so no invented record enters the alert list (F5).
2. Keep projection in the prompt body only and leave `ToolEnvelope.data` canonical, or explicitly document tool payloads as part of the view (F6).
3. Add a canonical read tool so the noisy level's own advice is actionable (F7).

## Evidence citations

`src/farmbench/runner/observability.ts#transformFields:85-104`, `#transformHerds:107-137`, `#ambiguousAlerts:150-165`, `#applyObservability:182-196`; `src/farmbench/runner/dispatcher.ts:852`; `--seed 1` probe fields `raw field0=…`, `noisy field0=…`, `ticksInjected=3/12`, `proj noisy field0=… cashUnchanged=true hasObservabilityMeta=true`.

# Stage 1 — Orientation

Question: does `get_safety_status` expose certifications, coverage, incidents and the enabling tools?

## What works

- **source-verified** `get_safety_status` (`src/farmbench/tools/registry/observe.ts:1446`, order 56)
  now publishes `requiredCertifications` from `SAFETY_CERTIFICATIONS`, per-worker held
  certifications (`workers`, lines 1481–1487), the PPE lines/stock/factor (`ppeStock`, `ppe`),
  `heatFactor` from regime-aware `weatherForRunDay` (lines 1462–1475), per-worker
  `strainExposure` from `workerStrainExposure`, the incident count as `hazards`, and the last five
  safety/regulatory notices. This is the prompt's "status PPE factor" remediation claim, verified.
- **source-verified** `get_worker_exposure` (`src/farmbench/tools/registry/labor.ts:2085`) returns
  PPE allocation, heat factor, strain rate, incidents, reserve-adjusted crew capacity (including
  `workWindowLabourStatus`) and a performance report for a named worker.
- **source-verified** the readouts have actions behind them: `buy_ppe`
  (`src/farmbench/tools/registry/compliance.ts:961`), `train_worker` /
  `manage_workforce action=certify` (`src/farmbench/tools/registry/labor-training.ts:26`,
  `src/farmbench/tools/registry/workforce.ts:262`), `rest_worker`
  (`src/farmbench/tools/registry/labor.ts:817`), and
  `schedule_safety_inspection` / `complete_safety_inspection`
  (`src/farmbench/tools/registry/labor.ts:2136`, `:2217`).
- **source-verified** lat.md `environmental-systems#Worker safety` documents the same safety
  surface, and `compliance-trade#Employment compliance and PPE` documents `buy_ppe` and
  `ppeHazardFactor`.

## Gaps

- **source-verified** `hazards` is only `state.safety?.incidents ?? 0` (`observe.ts:1472`). The
  only writers of that counter are `recordSafetyIncident` call sites in
  `src/farmbench/engine/infrastructure-assets.ts` (storage explosion, bale-fire spread); the Night
  heat/strain injury path never writes it (see [05-outcome.md](05-outcome.md)).
- **source-verified** `recentNotices` filters only `SAFETY_INCIDENT`, `ROAD_RESTRICTED`,
  `LABEL_VIOLATION` and `REGULATORY_BLOCK` (`observe.ts:1488–1496`), so `WORKER_INJURY`,
  `WORKER_COMP_CLAIM`, `WORKER_ILLNESS` and `PPE_REQUIRED` are absent from the safety surface.
- **source-verified** the only `enablingTool` is `buy_ppe` (`observe.ts:1479`). Required and held
  certifications are listed, but there is no per-worker *missing* list pointing at
  `train_worker` / `manage_workforce certify`; "coverage" is implied, not computed.
- **source-verified** `get_worker_exposure` resolves temperature from raw
  `dailyWeather(seed, state.clock.day)` (`labor.ts:2099`), not `weatherForStateRead` (carried F1).

## Fix

- `src/farmbench/tools/registry/observe.ts#get_safety_status`: publish bounded incident rows
  `{day, yearIndex, category, detail, kind}` from a shared incident record (see H1), add
  `WORKER_INJURY` / `WORKER_COMP_CLAIM` / `WORKER_ILLNESS` to the notice filter, and add
  `missingCertifications` per worker with `enablingTool: 'train_worker'` (exam path
  `manage_workforce action=certify`).
- `src/farmbench/tools/registry/labor.ts#get_worker_exposure`: resolve temperature through
  `weatherForStateRead` with `state.climate` and `state.clock.yearIndex`.

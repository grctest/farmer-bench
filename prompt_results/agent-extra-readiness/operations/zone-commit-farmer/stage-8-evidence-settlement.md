# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that composition holds, or is it cosmetic?

**Verdict: Not verifiable at runtime; source-verified for structure.** Runtime **not re-probed** (no dispatcher probe authorized; bash not used).

| Trace field | Evidence |
|---|---|
| Tool/schema | n/a |
| Registration/availability | commit paths are live from `createSchedulerSystem` |
| Handler | `applyZoneCompletion`, `applyZoneDECommit` |
| Engine mutation | field scalars, zone soils/stands, inventory |
| Scheduler/Night caller | advance loop `scheduler/index.ts:1056-1097` |
| Persisted state/invariants | commit bits and zone state persisted |
| Observation/alert | `ZONE_COMPLETE` effect only; no composed-multiplier readout |
| Ledger/NAV | indirect via inventory/lots |
| Source symbol | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` |
| Evidence class | source-verified; runtime not re-probed |

Source evidence shows the loop is real, not cosmetic: commits mutate persisted state and skip the whole-field duplicate. But no executed fixed-seed year was available to demonstrate that the composed field outcome matches the legacy whole-field outcome at 100% coverage. The headland-remainder arithmetic (stage 6) is provable without a probe; the D/E exactly-once claim is not.

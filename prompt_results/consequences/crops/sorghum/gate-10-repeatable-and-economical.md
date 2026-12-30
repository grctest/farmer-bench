# Gate 10 — Repeatable and economical

**Verdict:** Partially functional (source-verified). A second season is structurally
reachable and guard paths fail closed with typed codes; the replay/termination harness is
present. No runtime probe was executed, so termination and economic repeatability are not
observed. Two gaps affect repeatability of the intended strategy: sorghum cannot be
replanted through the paid replant path (F-03), and on the default zoned path the drought
hedge is not priced (F-01).

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool/action | `plant_field`, `harvest_field`, `sell_spot`, `settle_elevator`, `end_day`, `get_run_summary`/`get_nav_breakdown` |
| Registration / availability | `TOOL_REGISTRY`; `end_day` drives phase advance |
| Handler | Crop work-order handlers; run facade `endPhase`; `runner/` season loop |
| Engine mutation | `runTick` (`tick.ts:83`), `advanceFieldCrop`, year-index rollover; `computeNav`/`scoreFarmRun` |
| Scheduler / Night caller | `endPhase` runs `createStandardSystems` each phase; Night system settles storage/market; day-365 year boundary carries state |
| Persisted state | `clock.yearIndex`, `fieldHistory`, `ledger`, `finance`, lots, machine/soil/weed state |
| Observation / alert | `get_nav_breakdown`, `get_run_summary`, `get_field_status`; `assertStateInvariants` |
| Recovery action | `plant_field` next season, `terminate_crop`, sell/donate |
| Buyer/disposal gate | `settledLotPriceCents`; `assertLotSaleable` |
| Ledger/NAV | `computeNav` and `scoreFarmRun` on persisted truth; no per-run resets |
| Symbols | `runTick` (`tick.ts:83`), `computeNav` (`scoring.ts:1141`), `scoreFarmRun` (`:1408`), `assertStateInvariants` (`state/invariants.ts:256`), `requiredHarvestHorizonDays` (`run-config.ts:104`) |
| Evidence class | source-verified; no runtime probe |

## Guard-path / repeatability observations

- `harvestHorizonDaysForCrop('sorghum')` returns 365 (no special requirement), so a
  365-day run can reach the Sep 15–Oct 31 window without a horizon refusal.
- Work-order guards return typed refusals (`FIELD_OCCUPIED`, `FIELD_NOT_TRAFFICABLE`,
  `OUTSIDE_HARVEST_WINDOW`, `ELEVATOR_REJECTED`, `ALREADY_SETTLED`,
  `IMPLEMENT_INCOMPATIBLE`) rather than throwing on re-entry.
- Year 2: the previous stand/history/soil/ledger all persist; a failed or unharvested
  stand blocks re-planting until explicit `terminate_crop`, so a second season cannot
  silently reuse the field.
- `assertStateInvariants` runs every tick; any replay double-post or negative/NaN total
  fails closed.
- **Caveats:** no second-season termination was executed; `replant` is unavailable for
  sorghum; `get_replant_advice` reports `supported:false`.

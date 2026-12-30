# 01 — Orientation

## Scope

`get_herd_status`, `get_herd_health_status`, `get_advanced_reproduction_status`,
`manage_forage` `status`, `get_profit_levers` and `get_observation`; can the agent
see calving dates, lactation stage, care-due reasons, feed cover, manure standing,
and the next enabling tool?

## Stage verdict

**Fully functional (source-verified).** Every readout the stage asks for exists and
is reachable without a herd or a mutation. Calving due dates, lactation stage,
care status, feed cover, manure standing and next enabling tools are all persisted
and exposed. No caller-forged values are needed.

## Evidence matrix

| Gate | Public tool / action | Registration → availability | Handler / engine | Persisted state | Observation / alert | Evidence |
|---|---|---|---|---|---|---|
| Exposed | `get_herd_status` | `foundationToolEntries`, `phase: '*'` (lead window); reaches `herdStatus` at `src/farmbench/tools/registry/foundation.ts:315` | `herdStatus` reads `state.livestock` | `FarmState.livestock` (`HerdState`) | Per-herd `breeding.daysBred`, `lactationDay`, `care` (`careStatus`), `withdrawal`, `reserves`, `alerts` | source-verified |
| Exposed | `get_herd_health_status` | `herdHealthToolEntries` (`src/farmbench/tools/registry/herd-health.ts:137`), `LIVESTOCK_ONLY_TOOLS` | health programme read | `herd` health programme seam | programme coverage, vaccine potency, diagnostics | source-verified |
| Exposed | `get_advanced_reproduction_status` | `advancedReproductionToolEntries` (`src/farmbench/tools/registry/advanced-reproduction.ts:91`) | `advancedReproductionAlerts` | `herd.breeding`, sync protocol seam | pending AI, protocol state | source-verified |
| Exposed | `manage_forage` `status` | `forageToolEntries` (`src/farmbench/tools/registry-work-order-forage.ts:41`, case at :279) | view over inventory lots | `inventory` forage lots (`valueCentsPerKg`, `testedRfv`) | lot quality, test turnaround | source-verified |
| Exposed | `get_profit_levers` | `profitLeversToolEntries` (`src/farmbench/tools/registry/profit-levers.ts:21`) | `PROFIT_OPPORTUNITIES` | read-only | ranked lever list with prerequisite tools | source-verified |
| Exposed | `get_observation` | `observeToolEntries` (`src/farmbench/tools/registry/observe.ts:328`), order 0, phase `'*'` | `buildObservation` (`src/farmbench/engine/observe.ts`) | all state | `manureReadiness`, alerts, `herdDetail` | source-verified |

## Trace detail

- **Calving dates:** `herd.breeding` (`status`, `daysBred`) is read by
  `buildObservation` → `herdDetailView` / `calvingDue`, and by
  `src/farmbench/engine/observe-alerts.ts` which emits `calving:<id>:due` when
  `daysRemaining <= 14` (with `enablingTool: 'get_herd_status'`). `dystociaRisk`
  and the `CALVING_RISK` alert are derived from `damSideDystociaRisk(herd)` in
  `herdStatus` and name `manage_livestock requires assist_birth`.
- **Lactation stage:** `herd.lactationDay` is surfaced directly in `herdStatus`
  (`lactationDay: herd.lactationDay ?? null`), and the `dairyDryOffDue` alert fires
  at day 245 (`observe-alerts.ts:2181`). `manage_dairy action=get_dairy_status`
  (COW-02 resolved) is the companion read.
- **Care-due reasons:** `care: careStatus(herd, state.clock)` in `herdStatus`
  returns ledger-derived ages, `neglected` and per-day health penalty; the same
  `careStatus` feeds the welfare read.
- **Feed cover:** `reserves` from `reserveQualityReport` and `herdRationStatus`
  publish days of cover and ration completeness; `reserves.alerts` become
  `RESERVE_ALERT` foundation alerts with `enablingTool: 'manage_livestock'`.
- **Manure standing:** `buildObservation` publishes `manureReadiness` via
  `manureReadinessObservation` (MMP cadence, storage/freeboard, windrows,
  application records) with enabling tools `get_mmp_status`, `manage_manure`,
  `get_manure_applications`. The `herdStatus` staff also read
  `disposalCompoundingPreview` for dead stock.
- **Next enabling tool:** every alert carries `enablingTool`; effective names are
  validated by `validatedEnablingTool` in `foundationAlert` (`foundation.ts`).

## Gaps

- None blocking. The dry-off alert names `manage_livestock` for the subsequent
  ~60 dry days (see COW-07) but the read itself is present.


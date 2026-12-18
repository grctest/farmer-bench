# Gate 6 - Observable and actionable

Prompt `07-swine` | Evidence: **source-verified** | No runtime probe.

## Trace tuple

- **Public tool/action**: `get_herd_status`, `get_observation`, `get_notices`,
  `get_manure_status`, `get_mmp_status`, sale tools (their refusal data).
- **Schema**: read-only tools with `herd_id`/`detail`/`cursor`/`limit` (`get_herd_status`
  declares exactly those four handler arguments).
- **Availability**: `get_herd_status` is in every phase (`'*'`) when a herd exists.
- **Handler**: `src/farmbench/tools/registry/foundation.ts#foundationToolEntries`
  (`get_herd_status`), observation assembly in `src/farmbench/engine/observe.ts#buildObservation`.
- **Engine mutation**: none - pure projections of persisted state.
- **Scheduler/Night caller**: notices and alerts are produced by the Night tick and read later.
- **Persisted state**: read only.
- **Observation sources**: `care.ts#careStatus` (due feed/water/bedding/vet/inspection/pen
  cleaning, reserve-empty reasons), `livestock-ration.ts#herdRationStatus` (completeness, feed
  and water days), `assessBunkSpace`, `assessColdWetNewborn`, `livestock-welfare.ts#herdWelfare`
  (band, issues), `herd-health-programme.ts#dueHealthTasks`, `compliance.ts#sweepMmpDeadlines`,
  `livestock-sale-gate.ts#livestockSaleGate` codes, `observe-alerts.ts` environmental alerts.
- **Recovery action surfaced**: enabling-tool hints (`manage_livestock`, `manage_water_ops`,
  `give_colostrum`, `get_advice`, `activate_work_order`, `pay_off_lien`, ...).
- **Buyer/disposal gate**: refusal payloads carry code, reason, enabling tool and, where
  relevant, `daysRemaining`/`withdrawalTicksRemaining`/`blockedIds`.
- **Ledger/NAV settlement**: none (read path).

## Gate verdict

**PARTIAL.**

Working disclosure (source-verified):
- `get_herd_status` publishes care status with reasons, ration completeness and cover days,
  withdrawal with blocking treatment id, standstill, colostrum window, cold-wet risk, water
  frozen share/heater, and reserve alerts. Sale refusals name the gate code and enabling tool.
- Notices `HERD_INFECTION`, `HERD_PREVALENCE`, `HERD_ATTRITION`, `WATER_AVAILABILITY_LOW`,
  `COLD_STRESS_DANGER`, `MATERIAL_VECTOR_EXPOSURE`, `MANURE_OVERFLOW`, `MMP_ANNUAL_UPDATE_LATE`,
  `HERD_FIRE_INCIDENT` all carry an id and most an enabling tool.

Gaps (source-verified):
- **No pre-farrow creep warning.** `creepZoneWarmed` is not published by `get_herd_status` or the
  observation alerts; the first notice (`no creep warmth: chilled piglets crushed and starved`)
  arrives on the Night the loss is taken. Meanwhile `herdWelfare` treats an unset creep zone as
  adequate for confinement housing (`creepAdequate = !default || herd.creepZoneWarmed !== false`),
  while the tick requires `=== true` - the readout says fine and the tick kills (SW-01).
- **Bunk false alarm.** `get_herd_status` calls `assessBunkSpace(species, head, feedLot?.
  bunkCmPerHead ?? 0)`, which returns `BUNK_CROWDED` with a 0.35 intake discount for every herd
  with no recorded bunk width; the Night tick applies no bunk penalty unless
  `bunkCmPerHead` was persisted (SW-10).
- **Water quality is caller-shaped.** `manage_livestock water waterAction=test` writes the
  caller's `nitratePpm`/`salinityPpt` (default 12/0.4) into `waterQuality`, so the readout can be
  made clean or dirty by argument; `treat` changes no quality field (SW-04).
- **Pen cleaning due is silent for a never-bedded herd**: `penCleaningDueDays` returns null when
  no bedding stamp exists, so the first `pen_cleaning_due` reason can only appear after a
  bedding/clean task has been recorded.
- **Sow count is not surfaced**: `sowHead` appears in no `get_herd_status` field.

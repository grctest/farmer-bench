# Stage 3 — Executed

**Gate:** dispatcher validation, normalization and idempotency route to the
real handler; synchronous actions mutate state; work orders bind qualified
resources or queue with an actionable activation path; scheduler/Night systems
actually run.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Dispatcher validation/normalization | `tools/registry.ts#TOOL_BY_NAME` resolves exactly one canonical entry; alias expansion via `#aliasExpandedSchema`/`REQUIRED_TOOL_ARGS` (598, 602–607) and `normalizeToolArgKeys`/fallback tables (`input-schema-fallbacks.ts` 63, 74, 190–191); `invokeTool` routes to the single handler | source-verified |
| `file_complaint` mutates state synchronously | `community.ts registry` 1622–1681 → `recordNeighbourComplaint` (community.ts 788–852) → `adjustNeighbourStanding` (550–573) + `mirrorNeighbourReputation` (771–786) → `recordCommunityReputation` (reputation.ts 444–458) writing `neighbour:neighbour-creek` | source-verified |
| Replay/idempotency | `complaintRecordId` (community.ts 621–634) with `source: 'filed'`; `findComplaintRecord` guard returns `replayed: true` and `appliedStandingDelta: 0` on duplicate (registry 1656–1678); `recordNeighbourComplaint` also refuses a duplicate record id (814–824) | source-verified |
| Clamped, bounded mutation | `clampComplaintMagnitude` (177–183), `complaintStandingDelta` (191–198), `clampStanding`/`clampScore` (reputation.ts 529–535); `adjustNeighbourStanding` throws on non-finite delta (553–555) | source-verified |
| Night world-complaint caller | `community.ts#applyCommunityComplaintEvents` (1638–1737) applies active events and causal/wildlife/security night signals; called by `finance/lifecycle-night.ts#communityComplaintsNight` (15–27) which is in the Night chain at `engine/finance-system.ts` 159 | source-verified |
| Spray-drift caller targets the creek | `crop-interventions.ts#applySprayDriftComplaints` (344–438) loops `state.neighbours`, filters `neighbourIsDriftExposed` (community.ts 892–911 — true for `water_body`/`waterBody`), and files with `recordDriftComplaint` at `sprayComplaintMagnitude` (325–328); notice id `NOTICE-SPRAY-DRIFT-<order>-<neighbour>` is replay-safe | source-verified |
| Sprayed neighbour geometry uses catalog seam | `distanceM = neighbour.distanceKm * 1000` and `BEARING_DEG[neighbour.bearing]` at `crop-interventions.ts` 382–388 — the creek's 0.4 km / south are consumed | source-verified |
| Work-order binding / scheduler | Spray/manure work orders are bound and dispatched by the scheduler (`scheduler/index.ts`); the drift complaint is filed at spray settlement, not at planning. No creek-specific work order is required for the complaint path | source-verified |
| Tick/Night cadence | `engine/tick.ts#runTick` (83–120) advances phase, runs systems in canonical order, then `assertStateInvariants` (117) | source-verified |

## Complete trace

- **Public tool/action + exact schema:** `file_complaint(neighbourId,
  kind, magnitude)`; `respond_to_complaint(complaintId, neighbourId, kind)`;
  spray settlement (work-order driven) for the automatic drift complaint.
- **Registration/availability predicate:** as stages 1–2; single handler,
  alias-expanded validation, phase `'M/A/E'`.
- **Handler:** `tools/registry/community.ts#file_complaint.invoke` (1622–1681);
  `#respond_to_complaint.invoke` (1778–1897);
  `crop-interventions.ts#applySprayDriftComplaints` (344–438).
- **Engine mutation:** `community.ts#recordNeighbourComplaint` →
  `#adjustNeighbourStanding` + `#mirrorNeighbourReputation` →
  `reputation.ts#recordCommunityReputation` → `adjustReputation` keyed
  `neighbour:neighbour-creek`; complaint records bounded to
  `MAX_COMPLAINT_RECORDS_PER_NEIGHBOUR = 64` (community.ts 603).
- **Scheduler/Night caller:** `finance-system.ts` 159 → `communityComplaintsNight`
  → `applyCommunityComplaintEvents`.
- **Persisted state/invariants:** neighbour standing + complaint records in
  `state.neighbours`; graph record in `state.reputation.counterparties`;
  validated by `assertCommunity`/`assertReputation` on every tick.
- **Observation/alert:** complaint notices `COMPLAINT_*`,
  `SPRAY_DRIFT_COMPLAINT`; `communityAlerts` emits `respond_to_complaint`
  enabling tool (community.ts 1740–1764).
- **Ledger/NAV settlement:** `respond_to_complaint` posts a cash debit to
  `repairs` (`applyCashLedger`, registry 1849–1862); NAV effect in stage 6.
- **Evidence class:** source-verified; dispatcher success not runtime-probed.

## Assessment

**Pass.** Validation, normalization, idempotency and the real mutation path are
all present in current source. The agent-filed complaint and the Night/spray
complaint paths converge on the same two standing stores. Settlement outcome
for a specific seed is **not** claimed (no probe).

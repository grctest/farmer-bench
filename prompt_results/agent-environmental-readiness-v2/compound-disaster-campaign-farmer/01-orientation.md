# Stage 1 - Orientation

Lens: can the agent discover the scheduled campaign, its stages and its state
before acting? Evidence **source-verified**; no runtime probe.

## What works

- The events tool group (`src/farmbench/tools/registry/events.ts#eventsToolEntries`,
  orders 5-5.1) registers `get_events` (raw list / staged summary / lifecycle
  chains), `get_extreme_outlook`, `get_disaster_campaign`,
  `arm_disaster_campaign` and `get_events_summary`.
- `get_disaster_campaign` is read-only, phase `*`, and when a campaign is armed
  it returns the full resolved `schedule`, `activeStages`, `activeHazardCount`
  and `compoundFactor`; when nothing is armed it returns
  `active: false` plus `availableCampaigns` ids
  (`tools/registry/events.ts` lines ~201-237). This is new relative to the
  previous report, which only had the events readout.
- `get_events` with `action=summary` returns stage, magnitude (now
  band-interpolated from `rawSeverity`), severity and affected systems
  (`events-breadth.ts#summarizeEventBreadth` lines ~167-192).
- The observation publishes `campaignId`, `compoundFactor`,
  `activeHazardCount`, the disaster desk view and the incident board
  (`observe-views.ts#projectExternalities` lines ~2130-2157, typed at
  `observe.ts` lines ~3230-3232); active campaign events also appear in the
  disaster view with their compound stamp
  (`disaster-recovery-view.ts#disasterRecoveryView` lines ~136-220).
- `get_field_status` and `get_climate` provide the farm baseline, and
  `get_incident_status` exposes open incidents with remaining actions and
  deadline days.

## Re-audit status

- Previous "Medium": readout does not say whether the campaign is on track
  versus elapsed/skipped - **still present**. `get_disaster_campaign` shows
  `schedule` and `activeStages`, but `activeStages` is schedule-derived, so it
  can list stages that never materialised (`findings-and-fixes.md` N3).
- Previous "Medium": nothing armed by default - **still present** (M4), though
  the `compound-disaster-year` scenario and `availableCampaigns` mitigate
  discovery.
- New this pass: the observation's `compoundFactor`/`activeHazardCount` do not
  agree with the engine/tool values (N4), and an unarmed campaign cannot be
  previewed - `campaignId`/`activeStage` are declared in the fallback schema
  but ignored by the handler (N3/N10).

## Gaps for an agent

- Discovery of an unarmed campaign is a bare id list; there is no name, step
  count, span or hazard mix without arming it.
- No "next step" countdown, no skipped-step flag, no on-track/elapsed verdict.
- Two readouts publish different `activeHazardCount` values under the same
  name; the observation one includes incidents and does not dedupe campaign
  steps, and its expiry test is inclusive where the engine's is exclusive.

## Verdict

**Exposed and functional** for reads; preview and status semantics are
incomplete.

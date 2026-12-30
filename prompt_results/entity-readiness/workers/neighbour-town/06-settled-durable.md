# Observation and alerts

## Scope

Verify the relevant status tool and `buildObservation` disclose `neighbour-town`'s standing band, distance/bearing where relevant and the next enabling tool; a hidden standing change is agent friction.

## Evidence matrix

| Gate | Required fact | Source | Evidence |
|---|---|---|---|
| Status tool | `get_community` returns per-neighbour `band`, `standing`, `distanceKm`, `bearing` | `src/farmbench/engine/community.ts:457-545` | `source-verified` |
| Status tool | `get_community` returns `donationRules` (kinds + town reach) | `community.ts:505-508` | `source-verified` |
| Status tool | `get_reputation('neighbour:neighbour-town')` returns `band`, `termsMultiplier` | `tools/registry/community.ts:443-470` | `source-verified` |
| Observation | `buildObservation` projects `neighbours[]` with `standing`, `distanceKm`, `bearing`, `sensitiveCrop`, `lastInteractionDay` | `engine/observe-views.ts:3116-3151` | `source-verified` |
| Observation | `communityObservationBlock` exposes `averageStanding`, `band`, `complaintChain`, `intakeRemainingUnits`, `donationRules`, `standingLedger` | `engine/community.ts:1520-1605` | `source-verified` |
| Observation band gap | `neighbours[]` carries **no** per-neighbour `band` | `engine/observe-views.ts:3116-3151`; `engine/observe.ts:4705-4728` | `source-verified` |
| Enabling tool gap | no `nextEnablingTool`/`enablingTool` for the donation outlet or standing recovery in observation | `observe-views.ts:3100-3151` | `source-verified` |
| Refusal hints | donation rejections carry `enablingTool: 'get_community'` / `'end_day'` / `'delegate_work_order'` | `tools/registry/community.ts:285-341,1497-1515` | `source-verified` |
| Ledger/NAV readout | `environmentalQuality.standingCents` and `communityConduct` in observation | `observe-views.ts:3100-3108`; `scoring.ts:657-677` | `source-verified` |

## Trace

- **Status tool:** `get_community` (`registry/community.ts:497`) → `communityReport` → each neighbour row includes `band` (`neutral` at standing 50), `pricedStanding`, `donatedPoints`, `complaints`, `distanceKm`, `bearing`, `sensitiveCrop`, `waterBody`, and `donationRules {kinds, townMaxDistanceKm}`. `get_reputation('neighbour:neighbour-town')` adds `termsMultiplier`, `counterpartyKind`, `source`.
- **Observation path:** `buildObservation` → `observe-views.ts` environmental seam → `community: communityObservationBlock(state)` and `neighbours: state.neighbours.map(...)`. The observation exposes `standing` and `distanceKm`/`bearing`, `donationHistory` (last 8 receipts), and `community.band` for the **average**, not the town. It does **not** expose a per-neighbour band or the next enabling tool (`donate` / `respond_to_complaint`).
- **Alert path:** a standing change from a complaint produces a notice/alert via the complaint chain (`community.complaintChain`, `buildObservation` incidents/notices); a donation produces no alert, only the standing change visible via `get_community`.
- **Failure/recovery hints:** every donation refusal carries a specific code and an `enablingTool` (`get_community`, `end_day`, `delegate_work_order`, `borrow_operating_line` for cash). No equivalent hint for "raise standing" beyond `respond_to_complaint`'s own description.
- **Scheduler/Night:** `lifecycle-night.ts#communityComplaintsNight` maintains the complaint chain across ticks; `resetFoodBankIntake` restores the daily cap.
- **Persisted state / invariants:** `state.extendedSystems.foodBank` receipts (bounded by 10,000 in `assertFoodBankIntake`), `standing`, `complaints`, `donationStandingPoints`.
- **Exact symbols:** `buildObservation`, `communityObservationBlock`, `communityReport`, `communityConductScore`, `environmentalQualityBreakdown`.

## Status

- Settled/durable observation: **partial** — standing, geometry, band (via `get_community`) and donation rules are disclosed, but the observation omits the per-neighbour band and does not name the next enabling tool (TWN-M5).
- Evidence class: `source-verified`
- Runtime probe: not performed

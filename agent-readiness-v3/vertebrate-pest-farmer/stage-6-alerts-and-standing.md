# Stage 6 — Alerts and standing

## Intended behavior

Prompt section 3.6 asks whether high-pressure alerts and crop-damage complaints actually affect neighbour standing. `lat.md/precision-agronomy#Vertebrate pests` says "High observed pressure raises an agent alert via `wildlifeAlerts` and a `crop_damage` complaint kind in `COMMUNITY_COMPLAINT_KINDS`". `lat.md/community-welfare#Community standing` says `recordNeighbourComplaint` docks standing and `applyCommunityComplaintEvents` applies complaint events once at Night.

## What works now

- `wildlifeAlerts` (`src/farmbench/engine/wildlife.ts:442-475`) produces one `event` alert per field with a fresh observation whose observed pressure is ≥0.3, with `severity: 'high'` at ≥0.55 and `'medium'` otherwise. The message names the dominant observed species and an enabling tool: `install_wildlife_control` when no control is installed, `scout_wildlife` when one is (`src/farmbench/engine/wildlife.ts:463-470`) — a sensible next-step hint.
- The alerts are wired into the agent's per-round view: `buildObservation` spreads `wildlifeAlerts(state)` into `allAlerts` (`src/farmbench/engine/observe.ts:913`, block at 909-919). Seed-1 probe after scouting a corn field at 61% observed goose pressure returned exactly one alert: `"Wildlife pressure 61% on F-001 (goose); use scout_wildlife"`, `severity: "high"`. After installing a control the same alert persisted with the same enabling tool, confirming alerts are observation-driven and not suppressed by protection.
- Alerts use `observedWildlifePressure` from a fresh (≤30-day) observation (`src/farmbench/engine/wildlife.ts:279-313`), never the hidden `wildlifePressure`, so the alert channel does not leak hidden draws.
- The complaint vocabulary and standing machinery exist: `CommunityComplaintKind` includes `'crop_damage'` (`src/farmbench/engine/community.ts:13-19`), `COMMUNITY_COMPLAINT_KINDS` lists it (`src/farmbench/engine/community.ts:52-59`), and `recordNeighbourComplaint` applies −12 standing plus an increment (`:196-209`).

## What is broken or missing now

- **WF-01 (High): the `crop_damage` standing effect is entirely dead code.** `wildlifeCropDamageComplaint` (`src/farmbench/engine/wildlife.ts:316-329`) returns a `{kind:'crop_damage', fieldId, pressure}` descriptor for observed pressure ≥0.55 — but a full-source search finds **no caller**. `complaintKindForEvent` (`src/farmbench/engine/community.ts:270-283`) maps only `neighbour_drift_complaint`, `neighbour_odour_complaint`, `neighbour_runoff_complaint`; `applyCommunityComplaintEvents` (`:289-335`) skips every other event. No tool files a crop-damage complaint either. Seed-1 probe with 61% observed pressure (≥0.55) left all seven neighbours at `standing: 50`, `complaints: 0`. So high wildlife pressure never docks standing, and the persona stage "alerts and standing" is half-functional.
- Alerts repeat the same message every round with no state transition (no "controlled"/"mitigated" resolution), so they can become noise; this is cosmetic relative to WF-01.

## Exact fixes

1. **Wire the complaint.** In the Night community pass that calls `applyCommunityComplaintEvents` (or alongside it in the agronomy night pass), call `wildlifeCropDamageComplaint(field, clock)` for each field with a `WildlifeFieldState`, and on a non-null result call `recordNeighbourComplaint(state, targetNeighbourId, clock)` plus a deduplicated `NOTICE-COMPLAINT-CROP-DAMAGE-<fieldId>` notice. Choose the target via `nearestSensitiveNeighbour(state)` or a neighbour whose `cropId` matches the damaged field (`src/farmbench/engine/community.ts:118-125,234-250`).
2. Add `case 'neighbour_crop_damage_complaint': return 'crop_damage'` to `complaintKindForEvent` (`src/farmbench/engine/community.ts:270-283`) if the event-driven path is preferred instead of a direct call, and ensure the corresponding event is emitted at Night.
3. Dedupe with `uniqueNoticeId` (`src/farmbench/core/ids.ts`) so a multi-day high-pressure stretch cannot file unlimited complaints; cap to one complaint per field per season or per N days.
4. Regression test: seed 1, plant corn, scout until observed pressure ≥0.55, advance one Night, assert neighbour standing drops by 12 and a `crop_damage` notice exists.

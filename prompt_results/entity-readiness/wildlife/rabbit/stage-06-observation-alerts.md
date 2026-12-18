# Stage 6 — Observation and alerts

**Verdict: Partially functional.** Bounded noisy sightings, confidence, staleness and alerts are live and advisory-labelled; the status/install surfaces still fall back to hidden pressure on a stale sighting (RAB-02), and the advertised noise alias is ignored (RAB-05).

## Evidence matrix

| Gate | Claim | Exact symbol / source | Class | Verdict |
|---|---|---|---|---|
| Exposed | `wildlifeObservation`, `recordWildlifeObservation`, `wildlifeAlerts` | `wildlife.ts:231–269`, `771–826`, `829–880` | source-verified | pass |
| Reachable | 12 records/field, 30-day age, all-zero scout no-op | caps 140/146; prune 788–792; no-op 796–803 | source-verified | pass |
| Executed | Confidence 100→0 across age 0→30; stale flag | `wildlifeObservationConfidencePct` (571–578), `observedWildlifePressureStatus` (586–622) | source-verified | pass |
| Effective | Alerts name species, pressure, threshold-independent enabling tool | `wildlifeAlerts` (849–876): `scout_wildlife` if controls active else `install_wildlife_control`; crop-damage complaint branch | source-verified | pass |
| Observable | Observation publishes advisory noisy value, age, confidence, stale, `settlementInput:false` | `observe-alerts.ts:3931–3969`; `observe.ts:1203–1217` | source-verified | pass |
| Observable | Wildlife alerts advisory-labelled | `observe-views.ts:5041–5045` | source-verified | pass |
| Observable | Complaint kind `crop_damage` registered + Night caller | `community.ts#COMMUNITY_COMPLAINT_KINDS:129`, `wildlifeCropDamageNightSignals` (1334–1360), Night post (1541–1574) | source-verified | pass |
| Observable | **Stale sighting falls back to hidden pressure in status/install** | tool 204–208; `installWildlifeControl` 691–695 | source-verified | **fail — RAB-02** |
| Exposed | **Advertised `noiseMultiplier` is ignored (hardcoded 1)** | `input-schema-fallbacks.ts:104`; tool line 46, ignored-arg echo 123–125 | source-verified | **Low — RAB-05** |
| Executed | Wildlife scouting posts cash but no owner hours (unlike `scout_field`) | tool 94–106 vs `info-economy.ts:662–663` (`scoutingOwnerHours`) | source-verified | **Low — RAB-07** |

## Source-derived observation detail (not runtime-probed)

- `wildlifeObservation` clamps the caller multiplier to 0.5–2 and adds `(raw−0.5)·0.5·clampedNoise`, rounded 2 dp, clamped 0–1. Because `scout_wildlife` hardcodes `noiseMultiplier = 1`, the published sighting uses the fixed ±0.25 noise band; a caller-supplied `noise_multiplier` cannot change it (and is mirrored to `noiseMultiplier` by `normalizeToolArgKeys`, `registry-types.ts:346`).
- `observedWildlifePressureStatus` returns `pressure: null` and `stale: true` when the newest record is older than 30 days (`wildlife.ts:595–621`), so the observation slice honestly publishes null. But `get_wildlife_status` then computes `decisionValues = observation?.values ?? (field.wildlife === undefined ? undefined : wildlifePressure(seed, clock, field))` (tool 204–208): a stale sighting on a seamed field silently switches recommendations and `controls[].economicPayback` to the **hidden current pressure**. `installWildlifeControl` does the same (691–695) with the run seed. Together with the exact `fieldDamageFactor` (tool 219), an agent can read or exploit hidden truth without a fresh scout.
- Alert thresholds: pressure ≥ 0.3 raises a `wildlife:<field>` event; ≥ 0.55 adds a high-severity `crop_damage` risk alert (849–876). At Night, `wildlifeCropDamageNightSignals` files at most one `crop_damage` neighbour complaint per night (`MAX_WILDLIFE_CROP_DAMAGE_COMPLAINTS_PER_NIGHT = 1`, `community.ts:38`) with a dedupe by notice id / 7-day window (1542–1552).

## Complete trace

- **Public tool/action + schema:** `scout_wildlife` (generated schema: common keys ∪ noise aliases ∪ `fieldId`/`field_id`, `dry_run`); `get_wildlife_status` (generated read schema, `*`, `readOnly:true`); no `record_wildlife_observation` registration — it is an engine helper only.
- **Registration/availability:** `wildlifeToolEntries` orders 91.1–91.3; single spread; phase M/A/E for the two mutations, `*` for the read.
- **Handler:** tool 37–128 (scout), 190–283 (status), 147–177 (install).
- **Engine mutation:** scout appends a `WildlifeObservationRecord` and posts the fee; status/read mutates nothing; install appends a control.
- **Scheduler/Night caller:** `community.ts#applyNightComplaintSignals` region (1541–1574) files crop-damage complaints; `observe-views.ts:5041–5045` fans `wildlifeAlerts` into the observation alert list.
- **Persisted state + invariants:** `field.wildlife.observations` (12 cap, 30-day prune); `invariants-extra.ts:585–595`.
- **Observation/alert:** `observe-alerts.ts:3931–3969`, `observe.ts:629–656`, `observe-views.ts:5041–5045`; all advisory-labelled with `enablingTool` values that resolve to registered ids (`scout_wildlife`, `install_wildlife_control`, `get_wildlife_status`).
- **Ledger/NAV settlement:** scout fee only; alerts/complaints can affect neighbour standing (`community.ts#recordNeighbourComplaint`), not cash directly.
- **Exact source symbols:** `wildlifeObservation`, `recordWildlifeObservation`, `freshWildlifeObservation`, `observedWildlifePressure`, `observedWildlifePressureStatus`, `wildlifeObservationConfidencePct`, `wildlifeAlerts`, `wildlifeCropDamageComplaint`, `observe-alerts.ts` wildlife slice, `community.ts#wildlifeCropDamageNightSignals`.

## Findings

- **RAB-02 (High)** — stale hidden-pressure fallback + exact damage factor (shared with stage 4).
- **RAB-05 (Low)** — advertised `noiseMultiplier` hardcoded to 1.
- **RAB-07 (Low)** — wildlife scouting omits the owner-hour cost that `scout_field` charges.

## Resolved since prior audit

- **Resolved (WLD-*-08):** zero-draw scout on an unseamed field returns unchanged state and is not charged (verified).
- The historical report marked observation "partial" without naming the stale-hiding leak. Current source confirms the alert/observation slice is honest but the **status tool** is not; RAB-02 is re-derived, not inherited.

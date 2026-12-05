# Stage 2 — Playbook (`INCIDENT_PLAYBOOKS`)

**Verdict: implemented — 8 distinct kinds, real per-action costs and daily
losses. Asset effects exist for only 2 of 8 kinds; the rest are cash-only
paperwork by design.**

## Evidence matrix

| §3 gate | Evidence (source-verified) | Symbol / file |
|---|---|---|
| Exposed | All 8 kinds in one published constant; tool description enumerates them | `engine/emergency-response.ts:36-151`, registry `:28` |
| Reachable | Auto-open covers flood, barn_fire, hail, wind, replant_squeeze, power_outage (6/8); `animal_escape`/`chemical_spill` reachable only via manual `open_incident` or… (grep: no event mapping) | `events.ts:1097-1111` |
| Executed | Actions are distinct ids per kind with individual `costCents`; `respondToIncident` resolves step by id, rejects unknown (`VALIDATION_ERROR`) | `emergency-response.ts:438-445` |
| Effective | Cash: every action debits `repairs`/credits `cash`. Assets: flood flags, replant seed + stand reset (below). Others: no physical effect | `:468-492,184-280` |
| Observable | `get_incident_status` returns full incident records + alerts with `remainingActions` | registry `:97-118`, `emergency-response.ts:653-679` |
| Settled/durable | Playbook is a compile-time constant; incident progress persists in `extendedSystems.incidents` | `:327-332,301-318` |
| Repeatable | Same costs every incident; no per-kind cooldown (see INC-01/02) | `:36-151` |

## Published playbook (source-verified constants)

| Kind | loss/day | deadline | actions (cost¢) | total |
|---|---|---|---|---|
| barn_fire | 45,000 | 1d | evacuate 4,000; call_fire_service 2,000; isolate_power 1,500 | 7,500 |
| flood | 22,000 | 2d | move_machinery 3,500; sandbag 2,500; pump 3,000 | 9,000 |
| animal_escape | 8,000 | 1d | check_fence 1,200; recover 2,200 | 3,400 |
| chemical_spill | 18,000 | 1d | contain 2,800; notify 600; clean_up 3,600 | 7,000 |
| power_outage | 12,000 | 1d | start_generator 1,800; check_cold_chain 1,400 | 3,200 |
| hail | 16,000 | 1d | scout_stand 900; file_claim 1,200; prepare_replant 1,500 | 3,600 |
| wind | 14,000 | 1d | scout_stand 900; secure_structures 1,600; file_claim 1,200 | 3,700 |
| replant_squeeze | 10,000 | 3d | get_replant_advice 600; order_seed 2,200; replant_field 3,200 | 6,000 |

(`engine/emergency-response.ts:37-150`.)

## Complete trace

`INCIDENT_PLAYBOOKS[kind]` → `openIncident` copies action ids into
`remainingActions` (`:409`) → `respondToIncident` finds `step` by caller
action id (`:439`), charges `step.costCents` (×1.5 if escalated, `:442`) →
`applyPlaybookAssetEffect` (`:487-492`):

- `replant_squeeze.order_seed`: mints lot `seed-replant-<year>-<day>-<crop>`
  (100 units `REPLANT_SEED_UNITS`, value = action cost) if id absent
  (`:190-211`); crop = first `stage==='failed'` stand else `'corn'`.
- `replant_squeeze.replant_field`: resets first failed stand to `planted`
  with `REPLANT_YIELD_FACTOR=0.85` quality/population haircut and consumes
  100 seed units (`:212-249`); **no-op (still charged) if no failed stand**.
- `flood.move_machinery/sandbag`: fleet/structure-wide boolean flags
  (`:250-269`); `power_outage.check_cold_chain`: `coldStore=true` on all
  structures (`:270-278`) — consumed by flood exposure math
  (`infrastructure-assets.ts:1713-1722`).
- All other actions (incl. every barn_fire/hail/wind/spill/escape action):
  ledger cost only.

Overlap note (source-verified): `scout_stand`/`file_claim` ids repeat across
hail/wind playbooks but actions are scoped per incident, so no cross-kind
collision. Spill `clean_up` (3,600c) coincidentally equals the lat-published
machine-spill cleanup base in `machinery.ts` — separate counters, not merged.

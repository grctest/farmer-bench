# Consequence audit — grain trucks and hauling

Fresh source-first audit of `grain_truck_25t` and `grain_truck_second`, following
a load from field/bin through truck limits, travel, elevator receipt, quality
gates, buyer refusal, ledger and NAV.

## Run identity

| Item | Value |
|---|---|
| Seed | `1` (seeds `2`/`3` declared, **not executed** — source-only) |
| Ruleset | `standard` audit label; source forces `realism_v1` |
| Opening scenario | [[src/farmbench/engine/scenario.ts#buildStartingState]]: `grain_truck_25t` (condition 60, 6,500 h) in the opening fleet; `grain_truck_second` not owned |
| Observability / detail | `full` / `herd` |
| Perturbation / difficulty / stance | `baseline` / `standard` / `pragmatist` |
| Horizon | 365 days; 730 for receivables/carryover |
| Runtime | **not re-probed**: no dispatcher probe authorized; no tests/lint/typecheck/`lat check`/providers |

## Evidence classes

**source-verified**, **committed-artifact**, **runtime-probed** (none),
**historical** (prior reports only).

## Overall verdict

**Partially functional.**

- **Technical support:** load gate (payload/GVW/spring axle), delivery-booking requirement,
  truck double-booking refusal, freight posting, deterministic elevator receipt
  `L-<order.id>-ELEV` with quality provenance carried across, handling fee,
  pest-buyer gate, truck wear/fuel/breakdown/repair and sale are wired. The
  haul-spill and trailer-bed contamination seams have no caller.
- **Economic result:** freight is charged at booking and is not reversed when
  delivery later refuses or the order is cancelled; the payload check uses one
  56 lb/bu bushel weight for every crop.

## Caveats

- Opening day is in the spring-frost window (March-based day 1 → month 3), so the
  15,000 lb/axle limit is active at baseline.
- The second truck is a separate catalog id with a 7-day lead time and T1.
- Prior run replaced; prior findings re-adjudicated in `findings-and-fixes.md`.

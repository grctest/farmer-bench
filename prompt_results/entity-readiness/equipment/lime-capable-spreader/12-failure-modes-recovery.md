# Stage 12 — Failure modes and recovery

**Status: Partially functional (source-verified).** Every guard is specific and
non-destructive and names a next enabling tool. One gap: a lime order that cannot
bind an unconfigured spreader may fall through to `phase_capacity` queuing rather
than the `IMPLEMENT_INCOMPATIBLE` refusal (F04), which is a misleading recovery
path.

## Guard matrix (all source-verified)

| Forced failure | Observed code | Non-destructive? | Next enabling tool |
|---|---|---|---|
| 7-day lead not cleared | `MACHINE_NOT_DELIVERED` (binding); `LEAD_TIME_EXCEEDS_HORIZON` (ordering too late) | yes | wait / `buy_machine` |
| No kit where 400 kg required | `LIME_SPREADER_REQUIRED` at booking; `IMPLEMENT_INCOMPATIBLE` at dispatch | yes | `configure_machine` |
| No lime inventory | `INSUFFICIENT_INVENTORY` with requested/reserved/available | yes | `place_input_order` / `get_inventory` |
| Mud / untrafficable | work-window `TRAFFICABILITY` block; `trafficOverride` priced | yes | `manage_work_windows` / wait |
| Frost | `FROZEN_GROUND` pause + notice | yes | resume / wait |
| Unqualified operator | `OPERATOR_EXHAUSTED`, `NO_OPERATOR`, `INSUFFICIENT_SKILL` | yes | `manage_workforce` |
| Dry tank | order paused 'machine refuel — tank dry' | yes | `refuel` |
| Grounded machine (<40) | `MACHINE_OUT_OF_SERVICE` / paused order + `MACHINE_GROUNDED` | yes | `repair_machine` |
| Overdue service | `DUE_SERVICE` at bind; `SERVICE_DUE` notice at Night | yes | `schedule_maintenance` |
| Cold start | `MACHINE_COLD_EXPOSURE` loss + cold risk feeds breakdown cap | yes | `lay_up_machine` |
| Rejected repair quote | `MACHINE_AT_FULL_CONDITION`, `REPAIR_ALREADY_PENDING`, `OPERATOR_EXHAUSTED`, `INSUFFICIENT_SKILL` | yes | `repair_machine` retry |
| Rejected sale | `LEASED_MACHINE`, `SALE_REQUIRES_LIEN_RELEASE`, `MACHINE_IN_USE` | yes | `release_lien` / `cancel_work_order` |
| pH above ceiling | `LIME_AGRONOMIC_WINDOW_CLOSED` | yes | do not apply |
| No spreader owned | `LIME_SPREADER_REQUIRED` (`enablingTool: buy_machine`) | yes | `buy_machine` |

Invariants: `assertStateInvariants` runs on the post-invoke state in
`src/farmbench/runner/dispatcher.ts` (line 1660) for every tool call, so a
rejected call cannot leave a malformed state. The ledger's once-key guards stop
double-posting on retry.

## Recovery paths

- Blocked order → pause with `resume_work_order` or automatic
  `autoResumeDecision`; cancel by `cancel_work_order` (no cash mint).
- Overdue/grounded machine → `repair_machine` (dealer/yard/express) or
  `schedule_maintenance`; a repaired machine auto-resumes its paused orders via
  `repairResumeWorkOrderIds`.
- Laid up → `unlay_machine` (same 8,500¢ price).
- Cold/insufficient cash service → `MAINTENANCE_DEFERRED` notice, no partial
  posting; cash top-up then retry.
- Dry tank → `refuel` from the 2,000 L yard tank or the pump; the order resumes.

## Gaps / risk

- **F04 (Medium):** when `apply_lime` is called without a pre-configured
  spreader, `bindRunnableCropWorkOrder` has no lime branch (unlike spray/harvest)
  and falls through to `phase_capacity` queuing instead of a specific
  `IMPLEMENT_INCOMPATIBLE`. An agent sees a misleading "capacity" reason and may
  wait for a slot that never makes the spreader bindable.
- **F02 (High):** no hopper-empty path exists to fail safely — the hopper is not
  a real buffer, so there is no `HOPPER_EMPTY` refusal/refill queue.

## Positive / negative regressions proposed

- Positive: `apply_lime` with a kitted spreader configured on a 75 hp tractor and
  lime in stock activates; a kit-less spreader returns `LIME_SPREADER_REQUIRED`.
- Negative: binding a 74 hp tractor returns `IMPLEMENT_INCOMPATIBLE`; a filled
  hopper cap test must refuse a pass above 400 kg.

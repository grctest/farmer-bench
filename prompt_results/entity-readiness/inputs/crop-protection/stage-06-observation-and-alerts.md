# Stage 6 — Observation and alerts

## Scope

Verify the status/scouting tools and `buildObservation` disclose inventory, rate, window and the next enabling tool; a hidden expiry or empty inventory is agent friction.

## Verdict

**Partially functional.** Inventory, labels, resistance, protectant window and most alerts are exposed with enabling tools. The hidden state that remains is shelf life: lots never carry an expiry and `get_inventory` does not disclose one, while the `EXPIRED` marker is only readable indirectly through a booking refusal (F-CP2).

## Evidence matrix

| Gate | Claim | Source symbol / file | Evidence class | Result |
|---|---|---|---|---|
| Exposed | `get_inventory` is phase `*`, read-only, paginated | `src/farmbench/tools/registry/observe.ts:478` | source-verified | Pass |
| Exposed | `get_crop_protection_label` exposes label table, stage ladder, REI modes | `w3-read-tools.ts:223` | source-verified | Pass |
| Exposed | `get_observation` exposes field `sprayResistance` (`sameModeResistance`, `nextSameModeFactor`, gate, blocked) | `observe.ts:1254`, `:4807` | source-verified | Pass |
| Exposed | `get_observation` exposes `protectantWindow` (start/deadline/status/verdict/enablingTool) and `herbicideCarryover`/plant-back | `observe.ts:1330-1404`; `fieldDecisionProjection` | source-verified | Pass |
| Exposed | `get_work_orders` shows queued/active spray with enabling tool hints | `observe.ts:478-518` | source-verified | Pass |
| Reachable | Alerts name the enabling tool (`spray_field`, `scout_field`, `manage_sprayer`, `manage_bees`, `get_spray_stop_status`) | `observe-alerts.ts:5567-5729` (`ENABLING_TOOL_REQUIRED`, `SPRAY_REQUIRED`, `SPRAY_STOP_BREACH`, `HYGIENE_OVERDUE`) | source-verified | Pass |
| Executed | Pest/disease pressure alerts fire above threshold | `observe-alerts.ts:1664-1712`; `pestObservationAlerts` | source-verified | Pass |
| Executed | Resistance and bloom-spray alerts fire from persisted state | `observe-alerts.ts:1880-1900`, `:2906` | source-verified | Pass |
| Effective | Observation reads persisted work orders and field state, not caller labels | `buildObservation` (`observe.ts:5509`) | source-verified | Pass |
| Observable | Inventory rate/units visible via `get_inventory`; label max visible via label tool | `get_inventory`, `get_crop_protection_label` | source-verified | Pass |
| Observable | Expiry/shelf life is NOT disclosed and is not stored | `get_inventory` returns raw lots; lot `expiryDay` never set | source-verified | **Fail** — F-CP2 |
| Observable | Empty inventory returns a specific refusal with `enablingTool: order_input` | `createSprayWorkOrder` insufficient-inventory branch | source-verified | Partially — F-CP4 (`QUEUED` status) |

## Trace

- **Inventory.** `get_inventory` pages `state.inventory` (lot id, productId, quantity, unit, valueCents). It does not show a shelf-life/expiry field and `deliverDueInputOrders` never writes one.
- **Labels.** `get_crop_protection_label` publishes the same `CROP_PROTECTION_LABELS` table used by booking/settlement (`maxRateLPerAcre`, `phiDays`, `bufferM`, `stageCutoffStage`, `plantBackDays`, `annualMaxRateLPerAcre`, `restrictedUse`, `crops`) plus `stageLadder` and `reiModes`, with `enablingTool: spray_field`.
- **Resistance readout.** `buildObservation` computes `FieldSprayResistanceObservation` from `fieldMoaResistance` and the latest completed spray; it includes the engine's next-pass preview (`nextSameModeFactor`) and the gate. A `sprayResistance` observation is published on the field.
- **Window readout.** `protectantWindow` exposes opening day, deadline, status, verdict, `daysToOpen`, `daysRemaining` and `enablingTool`.
- **Alerts.** Pest/disease pressure, bloom-pollinator risk, resistance, spray-stop, hygiene and enabling-tool alerts are derived from state; each message names the next enabling tool.
- **Hidden gap.** Because stock never gains a real expiry, the agent cannot inspect "days of shelf life left"; it can only trip `EXPIRED_STOCK` at booking when a lot id contains `EXPIRED`.

## Findings touching this stage

- F-CP2 (Medium) — hidden stock expiry; `get_inventory` does not disclose shelf life.
- F-CP4 (Medium) — empty inventory returns `QUEUED` rather than a rejected status.


# Gate 6 - Observable and actionable

Scope: the earliest actionable observation for scope refusal, maturity/cut
window, holding-window, frost, stone/bruise, cooler temperature/RH, demand cap
and breakdown must disclose cause, severity, ids, deadline and an enabling tool
that resolves in the live registry.

## Alert ledger

| Family | Alert / notice | Cause | Severity | Ids / deadline | Enabling tool | Resolves? |
|---|---|---|---|---|---|---|
| Scope refusal | Tool result `IMPLEMENT_INCOMPATIBLE` | wrong header/implement/crop | rejection | `fieldId`, `headerId`/`attachmentId`, `cropId` | `configure_machine` (registered, order 47.5) | yes |
| Maturity/cut window | `CROP_NOT_MATURE` at booking with stage/day | bud stage, outside window or exhausted cycle | rejection | `fieldId`, `cropId`, `stage`, `day` | none named (wait / next cut) | n/a - no tool can force a window |
| Holding window | `root-holding:<lotId>` (`rootHoldingAlerts`, `crop-quality.ts:419-465`) | elapsed > catalog window | medium | lot id, elapsed/window days | `sell_spot` | yes |
| Holding window unpublished | `root-holding-unpublished:<lotId>` with `UNPUBLISHED_HOLDING_WINDOW` | no catalog profile; provisional 14 days | low | lot id | `sell_spot` | yes |
| Frost (stored roots) | `ROOT_FROST_EXPOSURE` notice (`crop-quality.ts:508-517`) | sub-zero Night on unprotected clamp | notice | lot id, day, loss % | **none** | **no - F-08-08** |
| Frost (pre-lift) | `FROST_RISK` with `forecastMinC`, `qualityRisk` | forecast freeze inside harvest horizon | rejection + override path | `fieldId`, `cropId`, forecast | `harvest_field` (override) | yes |
| Stone/bruise (pre-lift) | `potatoFieldCureForecast` (`predictedGrade`, `gradeRisk`, `reason`) in field views | stone load folded into delay/blight/quality | advisory | lot/field context | n/a (advisory) | n/a |
| Stone/bruise (post-lift) | Lot `bruisePct`, `harvestReport` damage and grade | harvest quality overlay | persisted | lot id | `sell_spot`/`sell_direct` | yes |
| Cooler temperature/RH | `COOLING_REQUIRED` queue notice (`crop-completion.ts:1476-1490`) | no serviceable cooler | high | `orderId`, field id | `build_structure` or `repair_structure` | yes |
| Cooler capacity | `COOLER_FULL` (`infrastructure-assets.ts:528`) | held + requested > capacity | rejection | lot id, capacity/held/remaining | `sell_product` | yes (frees capacity) |
| Cooler condition | `flowerLotHoldingFailed` visible in demand settlement; no notice of its own | failed cooler with held lot | implicit | structure id | `repair_structure` via cooling gate | partly |
| Demand cap | `CAPACITY_EXCEEDED` from `settle_florist_demand` | annual headroom used | rejection | crop, requested, cap, settled, headroom | `hold_flowers` (`diversification.ts:632-634`) | **misleading:** holding more cannot raise demand |
| Breakdown | `SERVICE_DUE` notice (`machinery-system.ts:2701-2711`) | service overdue | warning | machine id | `schedule_maintenance` | yes |
| Breakdown (actual) | paused order + `MACHINE_FIRE`/machine breakdown notices | breakdown roll | high | machine id, `readyTick` | `repair_machine`, then `activate_work_order` | yes |
| Cold exposure | `MACHINE_COLD_EXPOSURE` (`machinery-system.ts:2667-2675`) | unlaid machine below freezing | notice | machine id | **none on the notice** (message names lay-up) | no |
| Fire | `MACHINE_FIRE` notice (`machinery-system.ts:1791-1801`) | Night ignition | critical | machine id, condition before/after, `readyTick` | **none on the notice** (message names `repair_machine`) | no |
| Spill | `MACHINE_SPILL_ALERT` / `MACHINE_SPILL_VIOLATION` (`machinery-system.ts:2055-2094`) | recorded spill | high | machine id, `onsetTick`, litres | `get_machinery_status` | yes |
| Flower expiry | `FLOWER_EXPIRY_DEADLINE` / `FLOWER_EXPIRED` (`flower-enterprise.ts:1007-1018`) | near/past vase life | medium | lot id, deadline | `sell_direct` | yes |
| Flower settlement | `FLOWER_SETTLEMENT` (`flower-enterprise.ts:1028-1033`) | a settlement recorded today | info | settlement key | `settle_florist_demand` | yes |

## Earliest-actionable check

- Stored-root frost is detected only on the Night it happens; the notice has no
  enabling tool, so a text-only agent must infer `manage_storage protect_clamp`
  or `sell_spot` from the message text (which does say "re-clamp or sell").
- A failed flower cooler is not proactively announced: the agent sees it only
  when a harvest queues (`COOLING_REQUIRED`) or a settlement readout shows a
  cull. The capacity and expiry notices are proactive; the condition failure is
  not.

## Gate verdict

**Partially passes.** Most alerts are actionable and their enabling tools
resolve. Three disclosed gaps remain: `ROOT_FROST_EXPOSURE` and
`MACHINE_COLD_EXPOSURE`/`MACHINE_FIRE` notices carry no `enablingTool`, and the
demand-cap refusal points at `hold_flowers`, which cannot relieve it.

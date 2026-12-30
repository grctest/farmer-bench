# Findings and fixes

Re-derived from current source on 2026-12-29. Evidence class is `source-verified`
for every finding unless noted. Runtime behaviour was **not** re-probed.

Ranking policy: **Critical** = core-loop blocker, state corruption, harness crash or
money mint; **High** = advertised capability dead, materially misleading,
economically exploitable or major compliance gap; **Medium** = partial mechanic,
hidden state or material agent friction; **Low** = localized schema/doc/helper drift.

## Summary

| Id | Severity | Status | Finding |
|---|---|---|---|
| MSH-13 | Critical | open | `manage_shop` provider schema drops every operative argument. |
| MSH-16 | High | open | Shop repair quote uses the full-condition basis, not the NAV-restoring basis. |
| MSH-01 | High | open (new) | `orderParts` never resets `arrivesDay`, bypassing the lead time on repeat orders. |
| MSH-37 | High | open | Pivot-fire structure damage leaves `resaleValueCents` stale (NAV overstated). |
| MSH-30 | Medium | open | Infrastructure-inspection lines point at the wrong enabling tool. |
| MSH-31 | Medium | open | `manage_shop` `order`/`open` results hide cost, downtime and cover. |
| MSH-32 | Medium | open | Shop jobs do not ride the persisted pause/resume seam. |
| MSH-36 | Medium | open (new) | Per-round observation omits engine hours, service countdown and shop state. |
| MSH-38 | Medium | open (new) | `repair_machine vendor=yard` needs a `spare-parts` lot no tool can replenish. |
| MSH-39 | Medium | open (new) | Audit prompt requires a `standard` ruleset that no longer exists. |
| MSH-14 | High | **resolved** | Completed shop jobs are now pruned by `boundedShopJobs`. |
| MSH-33 | Low | open (new) | `orderParts` silently floors fractional quantities. |
| MSH-34 | Low | open (new) | `maintenanceDue` compares infrastructure `dueDay` without a year ordinal. |
| MSH-35 | Low | open (new) | No cancel path for an open shop job; bay-hour upgrade is free. |
| MSH-40 | Medium | **resolved** | Scheduled service no longer leaves a stale `readyTick`. |

---

## MSH-13 — Critical — `manage_shop` provider schema omits the real arguments

**Where:** `src/farmbench/tools/registry.ts#mutationToolArgKeys`,
`src/farmbench/tools/registry/shop.ts#shopToolEntries`,
`src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME`.

**Finding.** `manage_shop` has no hand-written `inputSchema` and no
`TOOL_ARG_KEYS_BY_NAME['manage_shop']` row. `fallbackInputSchema` narrows
`['action', ...COMMON_TOOL_ARG_KEYS]` by words in the tool description
(`mutationToolArgKeys`). Word-matching keeps only `action`, `dueDay`, `dueYearIndex`
and `evidenceComplete`; `partId`, `quantity`, `machineId`, `jobId` and `hours` are
dropped. `exportToolSchemas()` therefore publishes a closed
`additionalProperties:false` schema that cannot express any real shop action. A
schema-driven provider will never call `order`/`open`/`complete`/`upgrade`
correctly. (The generated `validationInputSchema` is domain-wide and does accept
those keys, so a model that ignores the schema will pass validation — which makes
the mismatch silent.)

**Fix.** Register an explicit hand-written `inputSchema` on the `manage_shop`
`ToolDefinition` (like `repair_machine`), or add a `TOOL_ARG_KEYS_BY_NAME` /
`AUDITED_TOOL_ARG_KEYS` row for `manage_shop` listing `action`, `partId`,
`part_id`, `quantity`, `machineId`, `machine_id`, `jobId`, `job_id`, `hours` and an
`action` enum (`due|order|open|complete|upgrade|status`). Keep
`additionalProperties: false`.

**Positive regression.** `exportToolSchemas()` for `manage_shop` contains
`partId`, `quantity`, `machineId`, `jobId`, `hours` and the action enum; a provider
call `{action:'order',partId:'oil_filter',quantity:2}` validates and reaches
`orderParts`.

**Negative regression.** A provider call `{action:'order',quantity:0}` or
`{action:'open'}` without `machineId` fails with a validation error naming the
missing field, not a silent no-op.

---

## MSH-16 — High — Shop repair quote charges the full-condition basis

**Where:** `src/farmbench/engine/shop.ts#openRepairJob` (quote expression);
compare `src/farmbench/engine/machinery.ts#dealerRepairQuoteCents`.

**Finding.** `openRepairJob` computes
`repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)`. That
basis has no hours/age depreciation and no `USED_MACHINE_SALE_HAIRCUT_PCT`, while
the condition restored is valued by `realisticResaleValueCents`. For the opening
`row_crop_tractor_150` a +20 repair costs **1,381,818c** and restores **155,455c**
of NAV (net −1,226,363c); the identical dealer repair costs 85,500c. The shop path
is strictly dominated and always NAV-negative. (The prompt's prior notes rated this
Critical; by the stated rubric — not a core-loop blocker, state corruption, crash or
money mint — it is a dead/ economically punitive advertised capability, i.e. High.)

**Fix.** In `openRepairJob`, replace
`repairQuoteCents(fullConditionValueCents(machine), appliedGain, express)` with
`dealerRepairQuoteCents(machine, appliedGain, express)` (or
`repairValueGainCents(machine, appliedGain)` floored at the dealer quote), matching
`machineRepairQuote`.

**Positive regression.** For a machine at condition 55, 5,800 h, the shop job quote
equals `dealerRepairQuoteCents(machine, 20, false)` and `quoteCents ≤
repairValueGainCents(machine, 20)`.

**Negative regression.** A machine whose full-condition value is large relative to
its realistic resale cannot be repaired through the shop at a charge greater than
the NAV it restores (assert the ratio ≤ 1 + express multiplier).

---

## MSH-01 — High — `orderParts` does not advance the arrival stamp on repeat orders

**Where:** `src/farmbench/engine/shop.ts#orderParts` (merge branch) and
`#onHandParts`.

**Finding.** When a `PartsLine` already exists, the merge keeps the old
`arrivesDay`/`arrivesYearIndex` (`line.arrivesDay ?? arrival.day`). Nothing in
`src/` ever clears or advances `arrivesDay` after delivery. Therefore:

- a second order for a delivered part id is **instantly** on-hand;
- a second order placed while the first is in transit becomes available at the
  first shipment's arrival instead of after its own `leadDays`.

This defeats the persona's advertised "order parts ahead of need" edge.

**Fix.** Track on-hand and in-transit separately (e.g. `onHand: number` +
`inbound: {quantity, arrivesDay, arrivesYearIndex}[]`), or at minimum when merging an
existing line set `arrivesDay`/`arrivesYearIndex` to the **latest** pending arrival
and subtract on-hand quantity from the in-transit gate. `onHandParts` should count
only the delivered portion.

**Positive regression.** Order 1 `oil_filter` on day 10 (lead 2 → day 12); day 12 it
is on-hand. Order 1 more on day 20 → still on-hand only after day 22, not
immediately.

**Negative regression.** Order 1 `bearing` on day 10 (lead 5 → day 15); the same call
merged with an in-transit line on day 11 must not make the second unit available
before day 16.

---

## MSH-37 — High — Pivot-fire structure damage bypasses the canonical condition write

**Where:** `src/farmbench/engine/machinery-system.ts#settlePivotFireExposure`
(structures branch).

**Finding.** The branch writes `{ ...structure, condition: max(0, condition −
PIVOT_FIRE_CONDITION_POINTS) }` directly. `resaleValueCents` is not recomputed, so
structure NAV (which `scoring.ts` reads from `resaleValueCents`) stays at the
pre-fire value while condition drops. Repeated exposure keeps condition falling
with no NAV consequence.

**Fix.** Route the structure write through
`applyStructureConditionWrite(structure, structure.condition − PIVOT_FIRE_CONDITION_POINTS)`,
as `repair_structure` and the storm path already do.

**Positive regression.** After a pivot fire, the damaged structure's
`resaleValueCents` equals `round(fullResaleValueCents × newCondition / 100)` and NAV
drops accordingly.

**Negative regression.** Re-running settlement for the same event id does not post
the liability twice (`pivot-fire-exposure:<eventId>` once-key) and does not
condition-drop twice.

---

## MSH-30 — Medium — Infrastructure inspections point at the wrong enabling tool

**Where:** `src/farmbench/tools/registry/shop.ts#shopToolEntries` (`case 'due'`),
`src/farmbench/engine/shop.ts#shopAlerts`, `src/farmbench/engine/observe-alerts.ts`
(`'shop:due'` → `schedule_maintenance`).

**Finding.** `maintenanceDue` returns both `machine` and `infrastructure` lines.
`manage_shop due` stamps every item with `enablingTool: 'manage_shop'`, and the
`shop:due` alert maps to `schedule_maintenance`. Neither tool can complete an
infrastructure inspection; the only path is
`inspect_infrastructure_asset` (`operations` domain).

**Fix.** In `shopToolEntries`, set `enablingTool` per `kind`
(`machine` → `manage_shop`/`schedule_maintenance`, `infrastructure` →
`inspect_infrastructure_asset`). In `observe-alerts.ts`, split the prefix mapping so
`shop:due:infrastructure:` resolves to `inspect_infrastructure_asset`.

**Positive regression.** `manage_shop action=due` returns an infrastructure line with
`enablingTool: 'inspect_infrastructure_asset'`.

**Negative regression.** A machine overdue line still names `schedule_maintenance`.

---

## MSH-31 — Medium — `manage_shop` results drop cost and downtime

**Where:** `src/farmbench/tools/registry/shop.ts#shopToolEntries` (`case 'order'`,
`case 'open'`).

**Finding.** `orderParts` returns `data: { id, costCents }`; the handler returns only
`{ id }`. `openRepairJob` returns `data: { id, costCents, replacementCover }`; the
handler returns only `{ id }`. The agent therefore cannot see the price it just paid
or the downtime/cover window, which is essential to the prevent-vs-reactive
decision.

**Fix.** Return `{ id: result.data.id, costCents: result.data.costCents, ...(replacementCover) }`
from both branches, and include `readyDay`/`readyYearIndex` in `open`.

**Positive regression.** `manage_shop action=order` result contains `costCents =
SHOP_PARTS[partId].costCents × quantity`; `action=open` contains `costCents` and
`replacementCover.feeCents`.

**Negative regression.** A rejected order still returns the code with no `costCents`
claim (no phantom charge).

---

## MSH-32 — Medium — Shop repair jobs bypass the persisted pause/resume seam

**Where:** `src/farmbench/engine/shop.ts#openRepairJob` /
`#completeRepairJob`; compare `tools/registry/machinery-repair.ts` and
`engine/machinery-system.ts#completeReadyRepairs`.

**Finding.** `repair_machine` captures `pausedWorkOrderIdsForMachine` into
`repairResumeWorkOrderIds` and `completeReadyRepairs` resumes exactly those. The
shop path sets `outOfService` but never captures the ids, and `completeRepairJob`
never resumes them. The scheduler pauses the bound order on the next progress pass
(reason `machine breakdown`), so the order stays paused after the shop job completes
and needs a manual `activate_work_order`.

**Fix.** In `openRepairJob` store
`repairResumeWorkOrderIds: pausedWorkOrderIdsForMachine(state.workOrders, machineId)`
on the machine (mirroring the direct repair), and either resume them in
`completeRepairJob` or teach `completeReadyRepairs` to handle a shop job the same
way (reuse `resumeWorkOrder` + operator/trafficability gates).

**Positive regression.** Open a shop job on a machine with an active order; after
`complete`, the order is `active` again only if its operator is available and the
field is trafficable.

**Negative regression.** An unavailable operator or an untrafficable field leaves
the order paused rather than silently resuming it.

---

## MSH-36 — Medium — Per-round observation omits engine hours, service countdown and shop state

**Where:** `src/farmbench/engine/observe-views.ts` (machinery observation `machines`
slice).

**Finding.** The `machines` slice publishes `condition`, `grounded`, `available`,
`laidUp`, `readyTick`, `coldStartRiskPct` and an `enablingTool`, but not `engineHours`,
`hoursUntilService`, `odometerKm`, `maintenanceScheduled`, `outOfService` (as a flag)
or open shop jobs. Service-due and shop-ready states only surface as alerts, so an
agent cannot plan around the countdown from the observation it receives each round
and must poll `get_machinery_status` / `manage_shop status`.

**Fix.** Add `engineHours`, `hoursUntilService`, `odometerKm`, `outOfService`,
`maintenanceScheduled`, and a bounded `shopJobs` (id, machineId, readyDay, kind)
projection to the observation `machines` slice (or a `shop` observation slice).

**Positive regression.** A machine at 96 engine-hours with `lastServiceEngineHours=0`
reports `hoursUntilService: 4` in `buildObservation`.

**Negative regression.** No shop state (fresh farm) yields an empty/omitted shop
projection rather than zeros that look like real stock.

---

## MSH-38 — Medium — Yard repair's `spare-parts` lot cannot be replenished

**Where:** `src/farmbench/tools/registry/machinery-repair.ts` (yard branch) and
`src/farmbench/engine/scenario.ts` (opening `L-004` spare-parts lot, quantity 1).

**Finding.** `repair_machine vendor=yard` requires an inventory lot with
`productId === 'spare-parts'` and consumes one unit. `manage_shop` sells distinct
part ids (`oil_filter`, `bearing`, …) that do not satisfy this gate, and no input
market or tool produces more `spare-parts`. After the single opening unit is
consumed, yard repairs are permanently refused with `PARTS_UNAVAILABLE`.

**Fix.** Either (a) let the shop's parts inventory satisfy the yard gate (map
`SHOP_PARTS` to the yard repair), or (b) add a `buy_spare_parts`/`order_parts`
purchase path that creates/extends a `spare-parts` lot. Document the chosen seam.

**Positive regression.** After a yard repair consumes one `spare-parts` lot, an agent
can restock and perform a second yard repair.

**Negative regression.** Without stock, the yard path still refuses with
`PARTS_UNAVAILABLE` and does not consume labour.

---

## MSH-39 — Medium — Requested `standard` ruleset does not exist

**Where:** `src/farmbench/engine/state/advanced-systems-state.ts#RulesetId`.

**Finding.** The audit prompt asks for `standard` and `realism_v1` results
separately. The engine has a single `RulesetId = 'realism_v1'`. `difficulty:
'standard'` is a difficulty tier, not a ruleset. No separate control exists.

**Fix.** Either drop the `standard` branch from the prompt/report contract, or, if
a real ruleset split is intended, re-introduce `RulesetId = 'standard' | 'realism_v1'`
with a documented divergence (then re-run this audit). For this report, record only
`realism_v1`.

**Positive regression.** Any report claiming a `standard` result cites a real
`RulesetId` literal.

**Negative regression.** A config supplying `rulesetId: 'standard'` fails validation
instead of silently running `realism_v1`.

---

## MSH-14 — High — resolved: completed shop jobs are pruned

`src/farmbench/engine/shop.ts#boundedShopJobs` drops the oldest completed rows when
opening a 13th job, so `shop.jobs.length ≤ 12` and `assertShopState` no longer
throws. No action required.

---

## MSH-33 — Low — Fractional quantities silently floored

**Where:** `src/farmbench/engine/shop.ts#orderParts`.

`!Number.isFinite(quantity) || Math.floor(quantity) < 1` accepts `2.7` and charges
for 2. **Fix:** require `Number.isSafeInteger(quantity) && quantity >= 1` and return
`VALIDATION_ERROR`. **Positive:** `quantity: 2` succeeds. **Negative:** `quantity:
2.7` is refused rather than rounded.

## MSH-34 — Low — Infrastructure overdue ignores the year

**Where:** `src/farmbench/engine/shop.ts#maintenanceDue`
(`overdue: asset.dueDay < state.clock.day`).

**Fix:** compare the absolute day ordinal `(yearIndex - origin) * 365 + day` using
`infrastructureOverdueDays` as the authority. **Positive:** an asset due on day 350
reports overdue on day 5 of the next year. **Negative:** an asset due on day 300
does not report overdue on day 10.

## MSH-35 — Low — No cancel path; free bay-hour upgrade

**Where:** `src/farmbench/engine/shop.ts#upgradeShopBayHours` / job lifecycle.

**Fix:** add `manage_shop action=cancel jobId=...` (refund policy, clear
`outOfService` only when no other open job exists), and price or rate-limit bay
upgrades. **Positive:** cancelling a not-ready job returns the machine to service
and records any partial refund once. **Negative:** cancelling an already-complete
job is refused with `ALREADY_CONTAINED`.

## MSH-40 — Medium — resolved: scheduled service no longer leaves a stale `readyTick`

`runScheduledMaintenance` preserves `readyTick` only when a repair is genuinely
pending (`pendingRepairTick`) and otherwise sets it to 0, clearing `outOfService`.
No action required.

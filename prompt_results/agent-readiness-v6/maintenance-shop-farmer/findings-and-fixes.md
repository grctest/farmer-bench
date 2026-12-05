# 45 Findings and fixes (severity-ranked)

Proposals only — no source modified. Each finding: exact file/symbol fix + proposed positive/negative regression (not run).

## F45-1 High — Repeat parts orders bypass lead time (arrival merge defect)

- **Evidence (source-verified):** `shop.ts#orderParts:186-194` merges into existing line keeping `line.arrivesDay`; `onHandParts:214-221` gates whole line quantity by that single arrival.
- **Fix:** one line per order (append new `PartsLine` with its own arrival; raise/adjust `MAX_PARTS_LINES` handling to count distinct parts for cap but retain per-order lines, or store per-part batches `[{qty, arrivesOrdinal}]`). Minimal: in `orderParts`, never merge — push a new line; in `onHandParts`, sum quantities of lines with `arrivesOrdinal <= now`; in `openRepairJob` consumption (:332-334), decrement earliest-arriving on-hand line. Owner: `shop.ts#orderParts`, `#onHandParts`, `#openRepairJob`.
- **Regression (positive):** order bearing day1 (qty1), order bearing day3 (qty1) → on-hand day6 =1, day8 =2; **(negative):** order after arrival → new qty not on-hand until its own lead day; open job before second arrival consumes only arrived stock (`INSUFFICIENT_INVENTORY` when 0 arrived).

## F45-2 High — Bay-hours upgrade is free

- **Evidence (source-verified):** `shop.ts#upgradeShopBayHours:115-132` returns `costCents:0`, no posting; tool exposes it directly (`registry/shop.ts:102-112`). Cap 64h.
- **Fix:** price upgrades (e.g. published cents/hour) posted balanced repairs/cash with cash gate, or remove the `upgrade` action and let bayHours be a fixed published 16 (config/state-seeded only). Owner: `shop.ts#upgradeShopBayHours` + `registry/shop.ts` upgrade case (surface cost in response).
- **Regression (positive):** upgrade 16→20h charges published amount once, bay gate uses 20; **(negative):** upgrade with insufficient cash → `INSUFFICIENT_FUNDS`, bayHours unchanged; upgrade beyond 64 → `VALIDATION_ERROR` (existing).

## F45-3 High — Dealer repair quote basis makes low-condition repairs NAV-positive

- **Evidence (source-verified):** `machinery.ts#dealerRepairQuoteCents:1045-1055` basis = current-condition resale; `repairValueGainCents:1066-1079`/`repairNetNavCents:1082-1090` compute true (higher) gain; `machinery-repair.ts:266-285` charges dealer basis (yard half). Shop path charges full basis (`shop.ts:325-328`).
- **Fix:** charge the full-basis quote (`repairQuoteCents(fullConditionValueCents(machine), gain, express)`) for dealer, and for yard charge a published fraction *of the full-basis quote* (not of dealer basis) in `machinery-repair.ts#repair_machine` (:270-285). Keep `publishedQuoteCents` as the charged basis. Owner: `machinery.ts#dealerRepairQuoteCents` (deprecate or re-basis) + repair handler.
- **Regression (positive):** condition 10, gain 20 dealer repair: cost = full×20% (±express), `netNavCents ≤ 0` (or published small positive only if intentionally subsidised); **(negative):** yard repair still cheaper than dealer by the published fraction and still requires part+crew — half-price must not become negative-NAV above dealer.

## F45-4 High — Night auto-service resets condition to 100 for overdue machines without booking

- **Evidence (source-verified):** `machinery-system.ts#runScheduledMaintenance:2593-2599` includes unbooked overdue; `:2656-2662` `repairMachine(machine, 100−condition, 0)`; cost `machineMaintenanceCostCents` (machinery.ts:267-273, resale-based when no purchaseCost).
- **Fix:** (a) restrict Night execution to `maintenanceScheduled===true` machines (unbooked overdue keeps `SERVICE_DUE` notice + deferred-upkeep accrual, no auto-reset); (b) routine service resets **clocks only** (engine-hour/odometer baselines), not condition — condition gain belongs to repair paths. Update `schedule_maintenance` description accordingly. Owner: `machinery-system.ts#runScheduledMaintenance`.
- **Regression (positive):** booked Evening service runs at Night: clocks reset, condition unchanged, charge == preview; **(negative):** unbooked overdue machine at Night: no posting, no condition change, SERVICE_DUE notice present, breakdown hazard unchanged.

## F45-5 Medium — Shop open allows duplicate jobs on one machine

- **Evidence (source-verified):** `shop.ts#openRepairJob:289-356` has no `outOfService`/existing-job check (contrast `machinery-repair.ts:90-99` `REPAIR_ALREADY_PENDING`).
- **Fix:** refuse when machine `outOfService===true` or an incomplete job with same machineId exists → `REPAIR_ALREADY_PENDING` with ready day/job id. Owner: `shop.ts#openRepairJob`.
- **Regression (positive):** first job opens normally; **(negative):** second open same machine (any part) → pending rejection, no part consumed, no payment.

## F45-6 Medium — Night ready-tick return conflates shop jobs with dealer repairs

- **Evidence (source-verified):** `machinery-system.ts#completeReadyRepairs:1031-1073` clears outOfService/workshopJobId for any machine past readyTick; shop benefit (condition/clocks) applies only in `shop.ts#completeRepairJob:423-447`.
- **Fix:** in `completeReadyRepairs`, skip/stamp machines whose `workshopJobId` matches an incomplete shop job (`JOB-…`/`HIRE-…` from shop seam): either complete the shop job atomically there (apply gain via same code path) or leave outOfService until `completeRepairJob`. Preferred: route through one completion helper shared by Night and tool. Owner: `machinery-system.ts#completeReadyRepairs`, `shop.ts#completeRepairJob`.
- **Regression (positive):** shop job ready day passes with no manual complete → machine returned **with** condition gain applied exactly once and job marked complete; **(negative):** dealer repair ready tick → returned as today (benefit already applied at call); double completion attempts → `ALREADY_CONTAINED`/no re-gain.

## F45-7 Low — Parts quantity floored silently; orders not idempotent

- **Evidence:** `shop.ts#orderParts:165-176` floor; no order idempotency key in tool (`registry/shop.ts:59-70` returns only partId).
- **Fix:** reject non-integer quantity (`Number.isInteger`) with `VALIDATION_ERROR` naming the value; return `{id, costCents, arrivesDay, arrivesYearIndex, quantity}` and accept optional `clientOrderId` deduped in shop seam.
- **Regression (positive):** integer order returns ETA+cost; **(negative):** quantity 1.5 → rejection, no posting; same clientOrderId retry → original line returned, no double charge.

## F45-8 Medium — Shop tool responses drop cost/ETA/alert detail

- **Evidence:** `registry/shop.ts:53-56` (alerts→id only), `:67,87,98` (success `{id}` only) vs engine returns (`shop.ts:381-402` cost+cover).
- **Fix:** pass through engine `data` (`costCents`, ready day, quote, replacementCover) and full alert objects in `due`; keep `{id}` for compat.
- **Regression (positive):** open returns quoteCents+readyDay+downtime matching status reread; **(negative):** due alerts retain message/severity (agent can act without observation call).

## F45-9 Medium — No preventive/reactive/no-maintenance profit lane

- **Evidence:** grep of lens registry shows synthetic machinery transforms only; no shop-loop arms (§3.7).
- **Fix:** add three-arm fixed-seed lane driving public tools (parts lead respected after F45-1, Evening schedule vs reactive dealer repair vs none-with-auto-service-disabled-or-modelled), publishing Δcash, ΔNAV, downtime days, breakdown count. Until F45-1..F45-4 land, lane would measure exploits — sequence after fixes or label arms with active defects.
- **Regression (positive):** lane runs all arms and publishes deltas with seed/horizon; **(negative):** lane fails (not passes vacuously) if any arm's service/repair call is rejected.

## F45-10 Low — Due/status readout disagreements

- **Evidence:** `maintenanceDue` km=500 for odometer-undefined machines (`shop.ts:258-261`) vs status `dueInKm:null` (`machinery.ts:694-700`); due lists all machines regardless of overdue.
- **Fix:** single helper for km-until-service semantics (null when odometer undefined) used by both; add `overdue` filter param or sort overdue-first with `dueCount` summary in `due` response.
- **Regression (positive):** both tools report identical countdowns for same machine; **(negative):** machine with 90h remaining shows not-overdue in both.

## Historical (resolved in current source — not findings)

- **MSH-12:** event damage now recomputes resale (`events.ts:1029` withRecomputedResale at condition 0; fire :2378 machinery.ts; storm infrastructure-assets.ts:1396). Prompt note "still open" superseded for the resale-staleness claim; runtime not probed.
- Service Night wiring (`createMachinerySystem`→`runScheduledMaintenance`), `withRecomputedResale` live callers (wear/repair/fire/storm/event), breakdown helper live callers, and post-split shop registration (`shopToolEntries` in TOOL_REGISTRY assembly) are all present in current source — consistent with prompt notes; current defects above are distinct.

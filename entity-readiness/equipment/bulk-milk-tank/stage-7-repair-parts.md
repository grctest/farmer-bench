# Stage 7 — Repair and parts

**Gate result: Partial.** Repair pricing, downtime, parts delay, express premium and rejection-with-no-debit all behave as advertised on the *machine*. But a tank under repair is not prevented from cooling milk (cooling is on the herd seam), and the yard skill/crew-hour gate applies only to named hired hands — the owner/no-worker path bypasses it.

## Evidence matrix

| Claim | Label | Exact source symbol (file:line) | Gate |
|---|---|---|---|
| `repairDowntimeDays` base 2/4 + parts delay − express − yard | source-verified | `src/farmbench/engine/machinery.ts:554-582`; parts `repairPartsDelayDays` `:540-546` | Executed, Effective |
| Parts delay 0 in stock / 5 peak / 2 otherwise; peak days 110–150, 270–310 | source-verified | `machinery.ts:540-551` | Effective |
| Express 1.5× cash and −1 day; yard half cash and −1 day | source-verified | `machinery.ts:537`, `:575-581`; `src/farmbench/tools/registry/machinery-repair.ts:162-196` | Effective |
| Yard needs skill ≥0.5 and 4 crew-hours | source-verified | `machinery-repair.ts:24-25`, `:94-116` (skill gate only when a hired hand is named), `:203-216` (hours only for named worker) | Effective — **fails for owner** |
| Rejected repair debits nothing | source-verified | `machinery-repair.ts:52-71,73-79,123-156,197-199` (all returns precede `applyEffects`) | Executed, Settled |
| Tank under repair cannot accept or cool milk | source-verified | `machinery-repair.ts:217-233` sets `outOfService`; `livestock-tick.ts:992-1005` ignores machine state | Executed — **fails** |
| Quote and condition post once via ledger | source-verified | `machinery-repair.ts:236-270`; `applyEffects` → `src/farmbench/engine/ledger.ts:132` | Settled |

## Full trace

**Public tool / exact schema.** `repair_machine` (`machinery-repair.ts:33`, domain `machinery`, phase M/A/E, order 46). Provider keys from `input-schema-fallbacks.json`: `machineId`/`machine_id`, `conditionGain`, `express`, `vendor`, `workerId`/`worker_id`, `yearIndex`/`year_index`. Handler also reads `operatorId`/`operator` (`:84-90`); `operator` is not in the closed schema (alias normalization covers `operator_id` only). `manage_shop open_repair_job/complete_repair_job` (`src/farmbench/tools/registry/shop.ts`) uses the same engine helpers.

**Registration / availability predicate.** Single `repair_machine` entry; `registry.ts:432-441` uniqueness. No phase/state prerequisite beyond M/A/E.

**Handler.** Resolves machine, validates `conditionGain` and `vendor`, applies the skill gate for a named worker, requires a `spare-parts` lot for yard repair, derives `partsInStock`/`peakSeason` from **state** (not caller), computes `repairDowntimeDays`, quotes via `dealerRepairQuoteCents`, checks cash, accrues worker pay for named helpers, and marks the machine `outOfService` with `readyTick`/`repairTimeDays`/`partsStatus` (`machinery-repair.ts:39-294`). Rejections return before any ledger write.

**Engine mutation.** `repairMachine` restores condition through `withRecomputedResale` (`machinery.ts:244-253`, `:286-298`); `readyTickAfterDays` converts downtime to ticks (`machinery.ts:645-653`). Inventory lot is consumed for yard parts (`:117-157`). Labour hours/pay updated for named worker (`:200-216`).

**Scheduler / Night caller.** `completeReadyRepairs` in `createMachinerySystem` clears `outOfService` when `readyTick` elapses (`machinery-system.ts:493-517`), called each tick at `:155`. `shop.ts#completeRepairJob` applies the real `repairMachine` gain after downtime (lat.md/machinery-labor).

**Persisted state + invariants.** Machine condition, resale, `outOfService`, `readyTick`, `repairVendor`, `partsStatus`, inventory quantity, labour state persist. `assertStateInvariants` validates ledger/cash and bounds. No invariant couples `outOfService` to `herd.cooler.working`.

**Observation / alert.** `get_machinery_status` publishes `repairTimeDays`, `readyTick`, `partsStatus`, `repairVendor` (`machinery.ts:256-259`); paused work orders surface `repair_machine` + `activate_work_order` recovery. No alert warns that milk is cooling "normally" while the tank is in the shop.

**Ledger / NAV settlement.** One `applyEffects` posting: `repairs` debit of `costCents + partsValueCents`, `cash` credit `costCents`, `inventory` credit `partsValueCents` when yard parts consumed (`machinery-repair.ts:236-262`). `repairValueGainCents`/`repairNetNavCents` reported in data (`:276-281`); NAV picks up condition via `resaleValueCents` (`scoring.ts:461`).

**Evidence class:** `source-verified`; no `runtime-probed` evidence.

## Findings

- **BT-01 (Critical, cross-stage)** — `outOfService` and condition from repair do not disable cooling. Fix: in `coolerForHerd`/`dairyTankTick`, consult the bound tank and treat `outOfService || machineGrounded` as `working: false`.
- **BT-10 (Medium)** — yard repair skill ≥0.5 and 4 crew-hours are enforced only for named hired workers; `W-owner` or omitted `workerId` skips both gates while still receiving half-cash pricing (`machinery-repair.ts:94-116,193-216`). Fix: apply the skill floor to the owner path via the owner skill source, or price owner hours explicitly before granting the yard discount.
- **BT-09 (Medium, cross-stage)** — `operator` alias read by the handler is not in the provider schema.

## Regression scenarios

| Finding | Positive scenario | Negative scenario |
|---|---|---|
| BT-01 | A tank at condition 58 sent for repair is `outOfService`; during downtime the herd's cooler reports `working:false` and milk warms; at `readyTick` cooling resumes. | Current: tank in shop still cools milk at full default capacity because only `herd.cooler` is read. |
| BT-10 | Owner with skill 0.3 requests yard repair: rejected `INSUFFICIENT_SKILL` or charged full cash + 4 owner-hours. | Current: omitting `workerId` grants half-cash yard repair with no skill check and no hours booked. |
| Core repair | Rejected repair (cash < quote, unknown machine, skill fail, no parts) leaves cash, condition and inventory unchanged. | Already holds: every rejection returns before `applyEffects`. |

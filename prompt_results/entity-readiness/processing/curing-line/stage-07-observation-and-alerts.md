# Stage 7 — Observation and alerts

Evidence frame: seed `1`, `standard` ruleset, default opening scenario, 365-day horizon (recorded, not executed). All current claims **source-verified**; doc intent **committed-artifact**; runtime **not re-probed**.

## Evidence matrix

| Gate | Result | Source symbol / line | Evidence class |
|---|---|---|---|
| Exposed | Pass — `get_value_added_status` registered once, `field_work`, phase `*`, read-only | `tools/registry/value-added-processing.ts:177-186` | source-verified |
| Reachable | Pass — no `available` predicate; readable in every phase | `registry.ts#toolsForPhase` `:1037-1039` | source-verified |
| Executed | Pass — status computes from persisted seam only | registry `:187-303` | source-verified |
| Capacity/batches/age/shelf life | Pass — usedTodayKg, remaining, batch age, days remaining, spoilage share | registry `:190-234`; `observe-alerts.ts:2323-2381` | source-verified |
| Next enabling tool | Pass — pending sale, spoilage disposal, cure deadline, process/graded hints | observe-alerts `:2251-2299`; value-added `:1281-1302` | source-verified |
| Price disclosure | Pass — engine register price and estimated revenue, never caller input | registry `:245-267`; observe-alerts `:2393-2422` | source-verified |
| Deadline wall | Pass — Night notices mirrored to `scheduled` with due year/day | `recordNightNotice` `:348-389`; `tools.md` `:33` | source-verified / committed-artifact |
| Settled/durable | Pass — read-only; no mutation or ledger effect | registry `:184`, `:236` | source-verified |

**Verdict: Fully functional.**

## Complete trace

- **Public tool/action + exact schema.** `get_value_added_status` / same action, domain `field_work`, phase `*`, `readOnly: true` (registry `:177-186`). Recorded schema keys `action`, `lineId`, `batchId` (`input-schema-fallbacks.json`), widened by `COMMON_TOOL_ARG_KEYS`. The handler takes no filtering argument and returns the whole seam.
- **Registration / availability predicate.** One entry at order `146.2` in `valueAddedToolEntries`; admitted by `isAgentAdmitted`/`providerVisibleTools`; phase `*` means every phase index (`registry.ts:983-999`). No prerequisite domain or `available` gate.
- **Handler.** `invoke(state)` (registry `:187-303`): `now = yearIndex*365 + day`; batches mapped to `{...batch, batchId, ageDays, shelfLifeRemainingDays, spoilageSharePct, packagingCostCents}` (`:190-209`); lines mapped to profile label, capacity, usedTodayKg, resale value and `auctionSettlement` (`:210-234`); `profiles: PROCESSING_LINES` (`:241`); `finishedLots` filtered by `id.startsWith('VAL-LOT-')` and enriched with `salePriceCentsPerKg` from `finishedGoodPriceCentsPerKg`, `expectedRevenueCents`, batch id, shelf-life remaining, spoilage share and `enablingTool: 'dispose_expired_finished_good'` when spoiled (`:242-300`). Note: the fresh, non-flower finished-lot row does not carry a sale-tool hint; the doc scopes the explicit `redirect: ['sell_direct']` hint to produce lines (`lat.md/crop-operations.md:121`), and the pending-expiry alert supplies the sale hint for curing — this is intended behaviour, not a finding.
- **Engine mutation.** None (read-only tool returns the same `state`).
- **Scheduler/Night caller.** `recordNightNotice` (`:348-389`) writes one id-keyed notice per deadline and mirrors deadlines into `state.scheduled`; `advanceProcessingNight` calls it for cure/expiry and expiry-settlement notices (`:1281-1303`). `observe-alerts.ts#valueAddedAlerts` (`:2229-2301`) projects spoiled and pending batches from the persisted seam; `valueAddedObservation` (`:2304-2442`) projects compact state. Wiring: `observe.ts:4664-4668`, `observe-views.ts:372`, `:5074`.
- **Persisted state / invariants.** Reads `extendedSystems.valueAdded`, `state.inventory`, `state.structures`, `state.notices`, `state.scheduled`; notice dedup is id-based (`recordNightNotice:355-373`) and validated by `assertNoticeStableIdReemission` when enabled (`tick.ts:110-115`).
- **Observation / alert.** `VALUE_ADDED_PENDING_EXPIRY_DAYS = 7` (observe-alerts `:2226`) drives per-batch pending alerts with `requires: 'sell within N day(s)'`, `enablingTool: 'sell_direct'`, `deadlineDay` and age/days-to-expiry data (`:2271-2299`); spoilage alert names `get_value_added_status` (`:2251-2270`). Night's curing notice uses code `VALUE_ADDED_CURE_DEADLINE` with a due day and `enablingTool: 'sell_direct'` (value-added `:1282-1291`), and expired notices name `dispose_expired_finished_good` (`:1295-1302`).
- **Ledger / NAV settlement.** None; all figures are derived from stored book values and the engine register price. `expectedRevenueCents` is `3,000 × quantity` before channel terms (registry `:264-267`), so it is a register estimate rather than a promised settlement price — disclosed as such in the tool description (`registry:186`).

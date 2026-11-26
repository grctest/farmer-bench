# Stage 7 — Repair and parts

**Stage verdict:** Functional. All evidence `source-verified`; runtime `not re-probed`. Seed 7 / `standard` / canonical opening / 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `repair_machine` quotes through `repairQuoteCents`/`repairNetNavCents` | `tools/registry/machinery-repair.ts#repairToolEntries:29-296`: `publishedQuoteCents:181-185`, `quotedCents = dealerRepairQuoteCents:186-190`, `netNavCents:277-281`; `engine/machinery.ts#repairQuoteCents:585-597`, `#repairNetNavCents:634-642` | `source-verified` | Executed / Effective | Pass |
| Downtime 2 or 4 days + parts delay 0 in stock / 5 peak / 2 otherwise, −1 express, −1 yard, floor 1 | `engine/machinery.ts#repairDowntimeDays:554-582`, `#repairPartsDelayDays:540-546`, `#isPeakRepairSeason:549-551` (harvest 270–310), `#REPAIR_EXPRESS_MULTIPLIER:537` | `source-verified` | Effective | Pass |
| Express 1.5×; yard half cash quote + spare-parts lot + skill ≥0.5 for 4 crew-hours | `tools/registry/machinery-repair.ts:162-196` (express `+50%` via `repairQuoteCents`, yard `quotedCents/2`), `:108-114` (skill gate), `:119-157` (parts lot), `:203-216` (`REPAIR_YARD_LABOUR_HOURS=4` `:25`) | `source-verified` | Effective | Pass — `PARTS_UNAVAILABLE`, `INSUFFICIENT_SKILL` fail closed and leave state unchanged |
| NAV debits true cost once | `tools/registry/machinery-repair.ts:236-262` posts `repairs` debit / `cash` credit (`costCents + partsValueCents`, cash leg `costCents`) and credits `inventory` for consumed parts; `engine/machinery.ts#repairMachine:244-253` recomputes resale through `withRecomputedResale:286-298` | `source-verified` | Settled | Pass — one ledger posting; no second cash mutation |
| `schedule_maintenance` shares the same quote/downtime basis | `engine/machinery-system.ts#runScheduledMaintenance:1151-1164` uses `repairQuoteCents(fullConditionValueCents, gain, false)` + `machineMaintenanceCostCents` | `source-verified` | Effective | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `repair_machine` (`action: repair`, `phase: M/A/E`, generated closed schema keys `machineId`/`machine_id`, `conditionGain`, `vendor`, `express`, `workerId`/`worker_id`/`operatorId`/`operator`; `tools/input-schema-fallbacks.json#repair_machine`).
- **Registration / availability predicate:** `repairToolEntries` spliced once at `tools/registry/machinery.ts:635`; `TOOL_REGISTRY` uniqueness `tools/registry.ts:432-441`; no availability predicate.
- **Handler:** `repair_machine.invoke` (`tools/registry/machinery-repair.ts:39-294`) validates machine, gain, vendor, operator, parts and cash; computes downtime/quote; returns `netNavCents`.
- **Engine mutation:** machine condition raised via `repairMachine`, `outOfService=true`, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`; `state.inventory` part lot consumed; `state.labour` worker fatigue/pay updated.
- **Scheduler / Night caller:** `completeReadyRepairs` (`machinery-system.ts:492-533`) returns the machine to service when `readyTick ≤ clock.ticks`; `repairQuoteCents`/`repairDowntimeDays` also consumed by `engine/shop.ts:262-271`.
- **Persisted state + invariants:** `machine.readyTick`, `partsStatus`, `repairVendor`, `condition`, `resaleValueCents`; `assertConditions` bounds condition and validates maintenance state (`invariants-extra.ts:644-661`); money invariants at `invariants.ts:896-905`.
- **Observation / alert:** status exposes `readyTick`, `partsStatus`, `repairTimeDays`, `repairVendor` (`tools/registry/machinery.ts:256-259`); `REPAIR_COMPLETED` notice.
- **Ledger / NAV settlement:** `repairs`/`cash` and `inventory` entries in one `applyEffects` call; NAV `repairNetNavCents = valueGain − cash cost`.
- **Callers / rollback / duplicates / units:** `repairQuoteCents` has four live callers; `repairNetNavCents` is read-only output; all rejections return unchanged `state`; cents integer via `Math.round`; no duplicate registration.

## Finding references

- No stage-specific finding. Cross-cutting caveat: the full-condition basis for a used combine is minted without hours/age haircut (`CC7-005`, Medium; stage 1), so repair quotes and NAV gains inherit that basis.

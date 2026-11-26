# Stage 8 — Repair and parts

**Stage verdict:** Partially functional (`PH2-008`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `repairQuoteCents` prices parts at `resale × gain / 100`, express ×1.5; `repairPartsDelayDays` 0 in stock / 5 peak / 2 baseline | `engine/machinery.ts#repairQuoteCents:585-597`, `#repairPartsDelayDays:540-546`, `#REPAIR_EXPRESS_MULTIPLIER:537`, `#isPeakRepairSeason:549-551` | `source-verified` | Effective | Pass |
| `repairDowntimeDays` base 2 (gain ≤20) or 4, plus parts delay, minus express/day and yard day, floor 1 | `engine/machinery.ts#repairDowntimeDays:554-582`; `readyTickAfterDays:645-653` | `source-verified` | Executed | Pass |
| Yard repair is half cash + stocked part + 4 crew-hours behind skill ≥0.5 | `tools/registry/machinery-repair.ts:24-25,119-157,162-216` | `source-verified` | Executed | **Partial — `PH2-008` (Medium)**: skill/hours only enforced when a hired `workerId` is supplied; owner/default path bypasses |
| `repairToolEntries` exposes full/express/yard with exact schema | `tools/registry/machinery-repair.ts#repairToolEntries:29-296` (keys `machineId`, `conditionGain`, `express`, `vendor`, `workerId` in `input-schema-fallbacks.json#repair_machine`) | `source-verified` | Exposed | Pass — one registration in `machineryToolEntries` |
| Rejected quote consumes nothing; restored condition/hours match quote | `tools/registry/machinery-repair.ts:52-71,197-199,217-293`; `engine/machinery.ts#repairMachine:244-253`; `completeReadyRepairs` `machinery-system.ts:493-533` | `source-verified` | Recoverable / Durable | Pass |
| `shop` alternative uses the same quote/downtime math | `engine/shop.ts#openRepairJob`, `#completeRepairJob`; `tools/registry/shop.ts#shopToolEntries` | `source-verified` | Reachable | Pass |

## Full end-to-end trace

- **Public tool / exact schema:** `repair_machine` (action `repair`, phase M/A/E, generated closed schema with `machineId`, `conditionGain`, `express`, `vendor`, `workerId`); `repair_structure`; `manage_shop` (separate domain).
- **Registration / availability predicate:** `repairToolEntries` spread at `tools/registry/machinery.ts:635`; one registration; no state predicate.
- **Handler:** validates machine id and positive gain, enforces vendor enum, finds stocked `spare-parts` for yard, computes peak season from clock, quotes against `resaleValueAtCondition`, books ledger, stamps `outOfService`/`readyTick`/`partsStatus`/`vendor`.
- **Engine mutation:** `repairMachine` restores condition and recomputes resale; inventory part consumed; worker fatigue/pay accrued only for hired yard work.
- **Scheduler / Night caller:** night `completeReadyRepairs` (`machinery-system.ts:154,493-533`) clears `outOfService` when `readyTick` elapses; paused orders recover via `activate_work_order`.
- **Persisted state + invariants:** condition/resale, `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`; invariants check money and condition bounds.
- **Observation / alert:** breakdown alert names `repair_machine`; `REPAIR_COMPLETED` notice; `get_machinery_status` exposes `repairTimeDays`, `vendor`, `partsStatus`.
- **Ledger / NAV settlement:** `repairs` debit / `cash` credit; `inventory` credit for consumed part; NAV uplift recomputed from full-condition basis.
- **Callers / rollback / duplicates / units:** `UNKNOWN_MACHINE`, `VALIDATION_ERROR`, `MACHINE_AT_FULL_CONDITION`, `PARTS_UNAVAILABLE`, `INSUFFICIENT_CASH`, `INSUFFICIENT_SKILL`, `NO_OPERATOR` all return unchanged state; integer cents; source-only.

## Finding references

- `PH2-008` — yard skill/crew-hour gate bypassable (Medium).
- `PH2-005` — stone-ingestion downtime no-op (High; stage 7).

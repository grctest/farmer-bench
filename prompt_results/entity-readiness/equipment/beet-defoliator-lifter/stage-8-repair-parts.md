# Stage 8 — Repair and parts

**Stage verdict:** Partially functional (`BDL-011`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| `repairPartsDelayDays` = 0 in stock / 5 peak / 2 baseline days; `repairDowntimeDays` base 2 or 4 by condition gain | `engine/machinery.ts#repairPartsDelayDays:540-546`, `#isPeakRepairSeason:549-551`, `#repairDowntimeDays:554-582` | `source-verified` | Executed | Pass |
| Express 1.5× price and one day saved; yard repair one day shorter, half cash, skill ≥0.5 and 4 crew-hours | `engine/machinery.ts#REPAIR_EXPRESS_MULTIPLIER:537`, `#repairQuoteCents:585-597`; `tools/registry/machinery-repair.ts:108-114,162-176,193-196,203-216`; `REPAIR_YARD_LABOUR_HOURS` at `:24-26` | `source-verified` | Executed | Pass |
| `repairToolEntries` exposes repair path with exact schema | `tools/registry/machinery-repair.ts#repairToolEntries:29-296`; `input-schema-fallbacks.json#repair_machine` (`machineId`, `conditionGain`, `vendor`, `express`, `workerId`, `dry_run`) | `source-verified` | Exposed | Pass |
| Rejected quote consumes nothing | `tools/registry/machinery-repair.ts:45-78,97-115,123-140,197-199` — all rejections precede inventory/ledger mutation and return unchanged state | `source-verified` | Recoverable | Pass |
| Restored condition/hours match the quote when back in the field | `tools/registry/machinery-repair.ts:60-64,217-235,263-292`; `engine/machinery.ts#repairMachine:244-253`, `#readyTickAfterDays:645-653`; `completeReadyRepairs` at `machinery-system.ts:493-...` | `source-verified` | Effective | Pass |
| Parts priced from 0/5/2 **cents** | No such cents pricing exists; 0/5/2 are **delay days** (`repairPartsDelayDays`), cash is `repairQuoteCents(resale, gain, express)` | `source-verified` | Effective | Prompt wording maps to days; source matches the delay semantics |
| Leased set has zero resale basis → 1¢ dealer repair quote | `tools/registry/machinery.ts:793-794` (lease sets `resaleValueCents: 0`, `fullConditionValueCents: 0`); `engine/machinery.ts#dealerRepairQuoteCents:605-615`, `#repairQuoteCents:590-596` (min 1¢) | `source-verified` | Effective | **Fail — `BDL-011` (Low)** |

## Full end-to-end trace

- **Public tool / exact schema:** `repair_machine` (action `repair`, phase M/A/E) generated schema; `repair_structure` (`machinery-repair.ts:297-396`); `manage_shop` (`engine/shop.ts`) with parts lead times.
- **Registration / availability predicate:** `repairToolEntries` spread once into `machineryToolEntries` (`tools/registry/machinery.ts:635`); no domain predicate.
- **Handler:** `repair_machine.invoke` resolves condition gain, vendor, worker skill, parts lot, computes downtime and quote, applies `repairMachine`, posts ledger, returns `publishedQuoteCents`, `netNavCents` and `downtimeDays`.
- **Engine mutation:** machine `condition` restored and resale recomputed from the stable basis; `outOfService: true` until `readyTick`; inventory part consumed on yard path; worker hours/pay accrued; ledger `repairs` debit / `cash` credit (plus `inventory` credit for parts).
- **Scheduler / Night caller:** `createMachinerySystem.run` calls `completeReadyRepairs` each tick (`:155`) and returns machines to service when `readyTick` elapses; paused orders can be re-activated.
- **Persisted state + invariants:** `readyTick`, `repairTimeDays`, `repairVendor`, `partsStatus`, `workshopJobId`, `expressRequested` persisted; integer cents and condition bounds enforced by `withRecomputedResale` and invariants.
- **Observation / alert:** `MACHINE_BREAKDOWN` alert names `repair_machine` and `activate_work_order` (`observe-alerts.ts:1499`); `get_machinery_status` reports out-of-service and ready state.
- **Ledger / NAV settlement:** one balanced posting; repair asset uplift priced from the same condition basis; NAV never double counts cash and asset.
- **Callers / rollback / duplicates / units:** no caller-supplied quote; `vendor` validated to `dealer`/`yard`; parts lot consumption integer; rejected calls leave ledger/inventory untouched. Source-only.

## Finding references

- `BDL-011` — leased-machine 1¢ repair floor (Low).
- `BDL-005` — if the set is never the bound machine, its own repair path is never triggered (High, stage 7).

# Stage 7 - Repair and parts

## Stage question

Does `repair_machine` quote through `repairQuoteCents`/`repairNetNavCents`, with downtime 2 or 4 days plus parts delay 0 in stock / 5 peak / 2 otherwise, minus express and yard, floored at 1; and does express cost 1.5x, yard cost half the cash quote and require a spare-parts lot plus a skilled worker for 4 crew-hours, with NAV debited once?

## Gate verdicts

| Gate | Verdict | Evidence class | Basis |
|---|---|---|---|
| Exposed | Pass | source-verified | `repair_machine` registered once (`repairToolEntries`). |
| Reachable | Pass | source-verified | Cash and (for yard) parts/worker gates are actionable. |
| Executed | Pass | source-verified | Handler prices the job and schedules downtime. |
| Effective | Pass | source-verified | Condition rises, resale recomputes from the stable basis, NAV nets the true cost. |
| Observable & recoverable | Pass | source-verified | Quote fields and `readyTick` published; `partsStatus` disclosed. |
| Settled & durable | Pass | source-verified | Repair idempotency key prevents a double charge. |
| Repeatable & economical | Pass (technical) | source-verified | `isRepairDuplicate`/`applyIdempotentRepair`. |

## Evidence matrix

| Claim | Exact file:line or symbol | Evidence class | Verdict |
|---|---|---|---|
| Downtime 2/4 + parts - express - yard, floor 1 | `src/farmbench/engine/machinery.ts:994-1022` (`repairDowntimeDays`) | source-verified | Confirmed |
| Parts 0/5/2 | `machinery.ts:980-986` (`repairPartsDelayDays`) | source-verified | Confirmed |
| Express 1.5x | `machinery.ts:977` (`REPAIR_EXPRESS_MULTIPLIER`), `:1025-1037` (`repairQuoteCents`) | source-verified | Confirmed |
| Net NAV = gain - cost | `machinery.ts:1082-1090` (`repairNetNavCents`) | source-verified | Confirmed |
| Idempotent repair | `machinery.ts:2410-2485` (`repairCompletionKey`, `isRepairDuplicate`, `applyIdempotentRepair`) | source-verified | Wired |
| Shop parts lead | `src/farmbench/engine/shop.ts#SHOP_PARTS` | source-verified | Wired |

## Full trace

- Public tool: `repair_machine` (repair tool entries in `registry/machinery.ts`).
- Handler: resolves the machine, computes the downtime and quote, checks cash/parts/worker for the chosen vendor, writes `outOfService` and `readyTick` with a repair key.
- Engine mutation: `repairMachine`/`applyIdempotentRepair` restore condition through `withRecomputedResale` (`machinery.ts:541-554`).
- Scheduler/Night: `completeReadyRepairs` (`machinery-system.ts:1034`) clears `outOfService` at the ready tick; `runScheduledMaintenance` handles routine service.
- Observation: quote breakdown (`repairQuoteBreakdown`), `partsStatus`, `repairVendor`.
- Ledger/NAV: one repairs/cash posting; NAV gain recomputed on the same basis scoring uses (`repairValueGainCents`).
- Invariants: condition 0..100, no duplicate repair for one key.

## Source-verified specifics

- Resale and repair both use the stable `fullConditionValueCents` basis, so repairing a low-condition machine cannot compound NAV (`machinery.ts:459-485`).
- Yard repair needs a spare-parts lot and a worker of skill >= 0.5 (shop gate), as the prompt describes.

## Gaps

- None material. No runtime probe.

# Stage 5 — Harvest

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Partially functional** (F14-07, Low).

## Scope

`harvest_fish_pond`; automatic work-order creation, real `harvest` operation, field/capacity binding, activation/completion, crew requirement, maturity gate, surviving-fish quantity, grade, unique lot ID; rejection enabling tool vs registered tools (F14-02/03 re-verified fixed).

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | One registration; required `pondId`, `workOrderId`; aliases normalized. | `src/farmbench/tools/registry/crop-animal-expansion.ts:524-598`; `animal-enterprises.ts#createFishHarvestWorkOrder` | source-verified | Pass |
| Reachable | Requires active `harvest` work order matching pond field; `activate_work_order` named when queued. | `src/farmbench/engine/animal-enterprises.ts#harvestFishPond:795-813`; `scheduler.ts#schedulerToolEntries` | source-verified | Pass |
| Executed | Handler binds order, checks season/crew/field, completes order and creates fish lot. | `harvestFishPond:773-902`; `src/farmbench/engine/scheduler/index.ts#runScheduler` | source-verified | Pass |
| Effective | Surviving fingerlings × 1.5 lb × growth factor → quantity; grade from health with immature B/C downgrade. | `harvestFishPond:818-840` | source-verified | Partial (F14-07) |
| Observable / recoverable | `WORK_ORDER_REQUIRED`/`WORK_ORDER_NOT_ACTIVE` with registered enabling tools. | `harvestFishPond:795-813` | source-verified | Pass |
| Settled / durable | Unique lot id via `uniqueNoticeId`; work order marked complete once. | `harvestFishPond:841-848` | source-verified | Pass |
| Repeatable / economical | Restock structurally available; profitability not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** `harvest_fish_pond` (`pondId`, `workOrderId`).
- **Registration / availability predicate:** active harvest work order bound to pond field; season window.
- **Handler:** `harvestFishPond` completes order, appends fish lot with unique id, retains residue seam.
- **Engine mutation:** lot created; work order completed; pond growth fields stripped.
- **Scheduler / Night caller:** work order created/queued and activated through the scheduler.
- **Persisted state / invariants:** lot id unique; expansion invariants hold.
- **Observation / alert:** enabling tools on rejection.
- **Ledger / NAV / settlement:** fish lot valued at catalog provisional price; cash at sale only.

## F14-07 (Low) — immature maturity gate

`harvestFishPond:815` gates on `status.growthDays <= 0` instead of `>= FISH_GROWTH_DAYS` (120). After one growth day a saleable, grade-discounted lot is produced. Fix and regressions in [findings-and-fixes.md](findings-and-fixes.md).

## Positive path

Harvest at 120 growth days with an active order; assert grade A, full quantity and unique lot id.

## Negative / guard path

Harvest without an active order → `WORK_ORDER_REQUIRED`; harvest after one day → currently yields a discounted lot (F14-07) rather than `NOT_READY`.

## Findings raised in this stage

- **F14-07 (Low)** — source-verified. F14-02/F14-03 re-verified fixed.

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/animal-enterprises.ts#sellFish`, `src/farmbench/engine/animal-enterprises.ts#fishPondStatus`, `src/farmbench/engine/animal-enterprises.ts#advanceAquacultureNight`. Historical stage analysis above is retained; no runtime probe was run.

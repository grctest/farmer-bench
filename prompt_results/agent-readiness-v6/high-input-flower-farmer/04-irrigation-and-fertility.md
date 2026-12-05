# 94 Stage 4 — Irrigation and fertility

| Gate | Evidence |
|---|---|
| Exposed | `schedule_irrigation` (`crop-animal-expansion.ts:292`), `schedule_fertigation` (`:347`), plus direct `irrigate_field`/`fertilise_field` (`field-work.ts:448,567`), all `M/A/E`. |
| Reachable | `schedule_irrigation` depth is sensor-derived (`sensorIrrigationAdvice`), `NO_IRRIGATION_NEEDED` when ≤0 (`:310-330`) — an agent cannot force a depth through this tool (direct `irrigate_field` accepts caller `mm` ∈ (0,100], `registry-work-orders.ts:2107-2122`). |
| Executed | `createIrrigateWorkOrder` → `maybeActivateCropWorkOrder(requireRunnable:true)` (`:2189-2191`); `schedule_fertigation` books both orders and rolls irrigation back if fertilizer booking fails (`crop-animal-expansion.ts:388-425`). Completion kinds dispatched in `applyCropWorkOrderCompletion` (`crop-completion.ts:1639-1650`). Scheduler: `runScheduler` (`scheduler/index.ts:678`). |
| Effective | Irrigate/fertilize completions mutate soil water/nutrients consumed by agronomy quality; charges post at completion (electricity expense seam noted `:2187-2188`). Label/REI gates live on the shared spray/fertilizer work-order path (single-mode strict label policy, `lat.md/compliance-trade.md:33`). |
| Observable | `assertIrrigationOrderGates` codes propagate; queued orders carry activation via scheduler. |
| Settled | Completion postings once (work-order state machine). |

**Stage verdict: Functional (source).** Friction (not ranked): fertigation atomicity covers booking,
not completion pairing — the two orders can activate in different passes (`lat.md/land-water.md:73`).

# 98 Stage 5 — Fatigue, PPE, and safety

Seed `1` / single ruleset / 365d. Runtime not re-probed; **source-verified**.

| Gate | Verdict | Evidence |
|---|---|---|
| Exposed | Pass | `rest_worker`, `buy_ppe`, `complete_safety_inspection`; `cut_gloves` profile exists (`labour-compliance.ts:154-158`, 2,800c, hazardFactor 0.6) |
| Reachable | Partial | `flowerCutPPEStocked` requires only **≥1 usable pair for the whole crew** (`labour-compliance.ts:167-170,202-208`) |
| Executed | Partial | `postFlowerCutLabour` refuses without gloves / over shift cap / without an employed operator (`labor.ts:244-266`) — **but** `applyFlowerHarvestCompletion` ignores that refusal `reason` and falls back to a cash labour posting, so the cut still settles ungloved and over-cap (`crop-completion.ts:1559-1580`). Contrast the cooler gate, which queues the order intact (:1399-1432) |
| Effective | Partial | PPE hazard factor is live in Night injury/machinery rolls (`labor-system.ts:411`, `machinery-system.ts:438-439`), and fatigue gates binding (`workerAvailable`, fatigue ≥90 refuses, `scheduler/index.ts:301,327`). But fatigue/skill never reduce flower lot value (stage 4), and booked cut hours are acre-fixed capped at 24 (`labor.ts:188-192`) regardless of crew size — hiring more hands split across a bigger crew does not change the booked hours or the value haircut (`flowerCutHoursValueFactor`, :195-203) |
| Observable | Partial | `ppeStatus` publishes allocation vs eligible heads (`labour-compliance.ts:211-230`); no alert ties crew size to glove pairs |
| Settled/durable | Pass | Injury/comp postings are Night-settled once per roll |
| Repeatable | Partial | `postFlowerCutLabour` once-key is `cropId:yearIndex:cut` (`labor.ts:238-240`) — a second field/zone's same-numbered cut reuses the first posting: no hours, no pay, no fatigue for its operator (SL-12) |

Trace: `buy_ppe` → PPE stock seam → `ppeHazardFactor` (Night rolls) + `flowerCutPPEStocked` (cut gate, soft) → fatigue via `updateWorkerDay` in both the completion posting and the per-tick labour-system accrual (`labor-system.ts:898-912` stem-rate hours — possible double accrual, SL-14).

Findings: SL-12 (Medium), SL-14 (Medium).

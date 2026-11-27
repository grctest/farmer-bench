# Findings and fixes — broiler

---

## F1 — HIGH — Planning-doc phase boundary drift (0–14/14–28/28–63 vs engine 21/42)
**Finding.** `livestock-ration.ts#BROILER_PHASES:112-116` and `broilerPhaseForAge:119-127` consume starter≤21, grower≤42, finisher after (runtime-probed: 21=starter, 22=grower, 42=grower, 43=finisher). The comment at `:108-110` calls 0–14/14–28/28–63 stale.
**Fix.** Correct the planning document; do not change the engine. Add `currentPhase`/`daysToNextPhase` to observation.
**Regressions.** +: day 22 requires broiler-grower. −: day 22 fed starter → incomplete ration + switch penalty.

---

## F2 — MEDIUM — `live_sale_only` is an observation/report concept, not a live accrual gate
**Finding.** `enterpriseDailyOutput:428-463` returns zero units for broilers and is consumed only by `observe-alerts.ts:2160`; actual sale value comes from `livestockSaleGate`/`processorDeliveryAcceptance`. No dispatcher probe confirmed no daily NAV gain.
**Fix.** Add a seeded assertion that growth alone does not post cash.
**Regressions.** +: cash only at sale. −: growing batch produces no daily revenue.

---

## F3 — MEDIUM — HPAI is operator-ordered, not natural
**Finding.** `livestock-reportable.ts:134-137` deliberately omits a natural poultry HPAI draw to preserve baselines; 6.2-mile zone only after `report_disease`.
**Fix.** Add a seeded low-probability draw or document operator-only contract.
**Regressions.** +: order → zone + once indemnity. −: zoned batch cannot sell.

---

## F4 — MEDIUM — No dedicated broiler routine ids
**Finding.** `CARE_TASK_SPECS`/`ROUTINE_PROCEDURES` are generic; no `mortality_pickup` or brooder-specific routine id confirmed (source-verified).
**Fix.** Add broiler routine entries and expose due chores in observation.
**Regressions.** +: daily care clears penalties. −: duplicate claim rejected.

---

## F5 — LOW — Broiler cull class reuses layer thresholds
**Finding.** `cullClassForHerd:1387-1398` applies the 400-day/condition/health spent-hen rule to broilers; a broiler's 63-day market life sits entirely inside `prime`, so the class is never used for normal sale.
**Fix.** Add a `market_ready` class for broilers at 3.5 kg/63 d.
**Regressions.** +: day 63 market_ready. −: underweight bird not market_ready.

---

## F6 — LOW — Water restriction is a factor, not a hard tool gate
**Finding.** `waterAvailable:false` lowers heat intake by 0.1 (`livestock-ration.ts:842`) and care status penalizes missed water (`care.ts:284`), but no specific `WATER_EMPTY` rejection was found.
**Fix.** Add an explicit water-outage code in the feed/water handler.
**Regressions.** +: water restored clears penalty. −: outage lowers intake with specific notice.

---

## F7 — LOW — Second-batch reuse not runtime-probed
**Finding.** Hatchery seam is reusable in source (`labor-system.ts:694-695`) but no fixed-seed probe confirmed immediate restart.
**Fix.** Add a two-cycle seeded regression.
**Regressions.** +: second batch placed after day 63. −: seam blocked → explicit code.

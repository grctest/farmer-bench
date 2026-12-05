# 2 — Cull signals (prompt 72)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

State-derived signal: `cullClassForHerd`
(`engine/livestock-cohorts.ts:1472`) — species tables from persisted
age/condition/health/disease/daysOpen; dairy (l.1579) triggers on aged-out,
chronic mastitis (≥3), low yield (<15kg/d via `dailyMilkKg`), open >120d,
condition ≤2, health <70, and high SCC. Price: `cullQuoteForHerd`
(`registry-livestock.ts:2443`) = `defaultCullPriceCentsPerHead` (weight/
condition via `cullValueCents`, `livestock-breeding.ts:88`) through
`cullPriceCurve` (class discounts: dairy_cow 0.6, open_cow 0.72, prime 1…)
with spent-hen catalog floor, then `procedureAdjustedSaleCents`
(`livestock-sale-gate.ts:145`, new/relevant symbol per prompt — live caller
confirmed at :2480 and sell :2645).

Caller-label discipline (sell path, l.2610-2631): caller `priceCentsPerHead/
priceCentsPerKg`, `commissionBps`, `shrinkPct` echoed ignored; caller
`cullClass` accepted only if **more** discounted than state class;
`monthsLate` only if ≥ state's. Upgrade-forgery is closed here.

Defects: **DC-05** — dairy `highScc = scc >= 350_000` compares herd SCC
(thousands/mL, ~100–800) to cells/mL (350k), so it never fires (reason string
even says "cells/mL" while printing herd units); and `lowYield` at DIM 0
(`woodLactationYieldLbPerDay(0)=0`) makes every just-calved / freshly bought
dry herd a `dairy_cow`-class cull at 0.6×. `cull_livestock` ignores the curve
entirely (DC-03).

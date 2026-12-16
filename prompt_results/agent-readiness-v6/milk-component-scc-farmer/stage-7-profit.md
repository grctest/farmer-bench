# Stage 7 — Profit

Verdict: **not verifiable** economically; **partially functional** technically
Evidence: source-verified; no runtime probe.

## Question
Do premium, high-SCC, warm-tank, withdrawn and missed-milking strategies differ through dumped units, realized price, inventory, cash and NAV?

## What source proves
- Component value is derived from persisted milk truth and worker skill (clamped); SCC discount lowers payable; temperature drives dump share with a full dump at 9 °C.
- Mastitis treatment posts cash cost and withdrawal that blocks sale, so treating has a real cost and a real quality benefit.
- Dumped milk loses inventory value; no alternate outlet can pay a blocked lot (`milkOutletBlock` zeroes payable for processor and alternates).
- Missed milkings reduce yield by 15% each with no recovery by later double sessions.

## What source cannot prove
The NAV ranking of quality strategies on a fixed seed within 365 days. Requires an authorized fixed-seed run; none performed. No reference profitability assumed.

## Technical repeatability
Repeat collect/sale cycles work; lots are unique; the tank capacity gate is soft (MC-02b).

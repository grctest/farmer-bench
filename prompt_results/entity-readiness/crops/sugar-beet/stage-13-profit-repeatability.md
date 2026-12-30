# Stage 13 — Profit, invariants and repeatability

**Verdict: Not verified** — no fixed-seed 365-day dispatcher probe was run (no operator authorization). Source-side invariants and repeatability mechanisms were verified.

## Evidence matrix

| Gate | Verification | Source symbol | Evidence |
|---|---|---|---|
| Exposed | Seed (55,000 seeds/ac @ 1¢/seed), N (150 lb/ac @ 55¢/lb), lime (3,500¢/t), `beet_defoliator_lifter` (8.5M¢ new / 4.46M¢ used / 191,250¢/mo lease), custom crew and freight all have catalog prices | `catalog/data/products/seed.json:199`, `fertilizer.json:6`, `soil_amendment.json:4`, `equipment.json:891` | source-verified |
| Settled | `scoreFarmRun` includes cash, receivables, inventory (lot value) and NAV; `postLedgerEntry` posts harvest costs and sales once; `assertStateInvariants` runs per tick | `engine/scoring.ts`, `engine/ledger.ts#postLedgerEntry`, `engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Repeatable | 3-year rotation interval, `rotationPathogenPressure`, `PLOW_OBLIGATION_HISTORY_MARKERS` and the 4-season field history survive the year boundary; the mandatory plow is enforced next season | `engine/crop-quality.ts#ROTATION_INTERVAL_YEARS:1778`, `engine/field-history.ts#PLOW_OBLIGATION_HISTORY_MARKERS:823`, `engine/scheduler/carry-over.ts:721` | source-verified |
| Repeatable | A second sugar-beet season after a plow is allowed (history interval satisfied) and uses the same catalog path; no time-of-year reset of the lifter or storage structure | `engine/scheduler/carry-over.ts`, `engine/crop-completion.ts` | source-verified |
| Guard paths | Late planting: 0.008/day slope + `FINAL_PLANTING_VOID_FACTOR 0.7`; frost harvest: `FROST_RISK` override; overlong clamp: no accelerated decay (F-05) and sugar/tare decay compounds (F-04) | `engine/timing-curves.ts:402,1033`, `tools/harvest-gates.ts:199`, `engine/crop-quality.ts:1674` | source-verified |

## Arithmetic (source-derived, not a profitability claim)

- Paper gross: `35 t/ac × 4,800¢/t = $168,000/ac` before tare. With a 6% tare `quantityFactor`, ≈$157,920/ac. This is a catalogue reference, **not** realised revenue.
- Paper input: seed `55,000 × 1¢ = $550/ac`; N `150 lb × 55¢ = $82.50/ac` (P/K/lime extra).
- Realised price is moved by: tare quantity factor, sugar/tare value factor (0.75–1.2), the 0.8× unsigned fallback, grading factor, clamp spoilage, and the mandatory plow.
- Under F-01 the first legal harvest in the default weather already lands at sample grade (sugar 15.35 / tare 14.65 at q=0.95, water 0.65), value factor 0.914; a signed contract then pays a 15% sample haircut on a lot whose quality factor is also low, so the reference gross is heavily unreachable in the normal calendar.

## Limits

- No fixed seed/ruleset/opening scenario/horizon was fixed and no dispatcher probe executed; runtime terminal state, receipts and seed-to-sale reconciliation are **not verified**.
- Technical support and economic viability are reported separately: the loop is mostly present (technical), but economic viability is not established and the grade economics are affected by F-01/F-02/F-03/F-04.

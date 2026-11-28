# Stage 3 — Mycotoxin risk

Design intent: wet holding must raise a risk that reaches grading, not just a warning.

Current source: `mycotoxinRiskIndex` is defined at `engine/drying.ts:751`. Live callers: `bin-entry.ts:149` (holding gate), `market-channels.ts:120`, `logistics.ts:1591`, `observe-views.ts:587,635`, `markets-tool-sell-spot.ts:501-512`, and `effectiveGradeForLot` (`drying.ts:824-830`). `effectiveGradeForLot` is the single sale-grade gate shared by spot/elevator/direct/Night fills, returning `sample` at or above `SAMPLE_GRADE_MYCOTOXIN_THRESHOLD`.

Verdict: **works.** Risk reaches grade and therefore price through one authoritative gate; the prior "advisory only" suspicion is false. [source-verified]

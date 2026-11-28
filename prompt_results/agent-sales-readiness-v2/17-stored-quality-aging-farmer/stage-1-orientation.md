# Stage 1 — Orientation

Design intent: `lat.md/crops.md#Crop quality and rotation memory` requires stored days, current grade and expected degradation to be visible before the agent decides.

Current source: the storage slice in `buildSalesObservationSlices` (`observe-views.ts:445-476+) publishes `grade` (`:467`), `moisturePct` (`:464-466`), storability/curing/loss fields (`:468-476`) and a risk summary with `sampleGradeSuspected`/`wetHolding` (`:433-441`). The sales slice publishes the authoritative `spotQuoteCentsPerUnit` (`:672-673`). However `storedYearIndex`/`storedDay` and `daysInStorage` are **not** published — F17-02.

Verdict: **partial.** Current grade is observable; stored-day count and a projected post-dry settlement price are missing. Fix: add `daysInStorage`, `nextGradeThresholdDays`, `projectedSettlementCentsPerBu` to the storage/sales slice. [source-verified]

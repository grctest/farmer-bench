# Stage 3 — Mode rotation

Tools: `spray_field` + activation (see prompt 40 Stage 4 for booking gates).

| Element | Evidence (source-verified) |
|---|---|
| Registration/handler | spray booking stamps mode via withRecordedSprayMode (field-work-resistance.ts:36-69; productMode from sprayer-hygiene.ts) called at field-work.ts:441 |
| Engine mutation | fieldMoaResistance (agronomy.ts:603-690): per-mode map from completed sprays, streak reset on mode change (:659), underdose vs label (:663-670), tank-mix conflict (:671-675), resistanceFactorAfterSpray increments (application-constraints.ts:1805-1826). Mechanical weed passes relieve all modes −0.1 (:638-650) |
| Resistance stamp (weed passes) | weedResistanceForOrder stamps per weed pass with same-mode accrual + shared-machine carrier; notice enables manage_sprayer clean (crop-operations.ts:1604-1644) |
| Gate | sprayResistanceDecision blocked ≥0.9 → RESISTANCE_LIMIT at next booking (field-work-resistance.ts:22-33,214-226); scout advice "rotate mode" (field-work.ts:919-920) |
| Night caller | Night agronomy fieldMoaResistance capped 0.5 for quality (agronomy.ts:1603); invariants read it (invariants.ts:645) |
| Persisted | Derived from completed workOrders + effectData.modeOfAction; durable across years (prior-year seeding — flaws in 40 M-40-4 apply here too) |
| Observation | scout_field resistance/resistanceLimit/resistanceVisiblePressure (field-work.ts:893-898); scoutingVisibleResistance (application-constraints) |
| Ledger/NAV | Efficacy loss via sprayCoverageEfficacy + resistance → quality |
| file:symbol | agronomy.ts#fieldMoaResistance; field-work-resistance.ts#withRecordedSprayMode/#sprayResistanceDecision; application-constraints.ts#resistanceFactorAfterSpray; crop-operations.ts#weedResistanceForOrder (via completion) |
| Evidence | source-verified |
| **Gate verdict** | **Partial** — completed-order truth and rotation reset are live; prior-year seeding flags flaw (40 M-40-4) and projection divergence carry over. Accumulated `resistanceStampAfterPass` (+0.06/pass, application-constraints.ts:1842-1859) is a second accrual authority used by weedResistanceForOrder stamps, distinct from resistanceFactorAfterSpray used for sprays — two stamps can disagree on same field (Low, see findings L-41-2) |

# Stage 7 — Decision effect

**Question:** does refreshing a stale item change a work order or settled outcome?

**Source-verified — yes for imagery and advice.** `applyImageryPrescription` charges `PRESCRIPTION_COST_CENTS = 45,000`, writes per-zone factors through `variable-irrigation.ts#setVariableIrrigation` (at most `MAX_VRI_ZONES` zones), and `variableIrrigationFactor` scales effective water in irrigation settlement — so a refreshed reading changes a real field decision, not just a notice. A stale order is refused before the charge.

Advice refresh produces a new `signalRef`; `market-advice.ts#advanceAdviceNight` delivers a fresh observation at its due date and `adviceSaleDecision` lets `sell_spot` apply `adviceSalePriceMultiplier` within `ADVICE_SALE_PRICE_CAP_BPS`. An expired `signalRef` returns `STALE_ADVICE` and cannot move cash.

Letters route to real tools via `letters.ts#routeLetter` and the `letterDispatcher` in `registry/letters.ts` (e.g. `test_forage` → `forage.ts#testForageLot`, `consult_union_rep` → `consultation.ts#requestConsultation`), so routing a fresh letter can change a herd-feed or payroll decision. A stale/unrouted letter simply remains unrouted.

**Verdict:** functional. The decision impact of the missing advice pre-alert is that an agent can arrive at a decision with an expired read and only learn after the call. No additional finding.

# Stage 7 — Decision effect

**Question:** does the fresher, tighter reading change a work order or settled outcome?

**Source-verified — settled sale effect, not work orders.** A price-topic signal delivered by `market-advice.ts#advanceAdviceNight` is resolved by `adviceSaleDecision` (lines 399-423) and consumed by `sell_spot`, which applies `adviceSalePriceMultiplier` (lines 438-455): `drift = (observation.value − enginePrice)/enginePrice`, clamped to `±ADVICE_SALE_PRICE_CAP_BPS/10000`. Because subscription fidelity tightens `observation.value`, a covered source can move the sale price more precisely toward the paid signal — within the published cap. Nothing in the subscription path reaches the scheduler or work-order activation.

**Observation seam:** `adviceSaleMemo` (line 425-428) records the reference and `value±errorBand` in the ledger, so the paid-for precision is auditable. `buildObservation.infoView.pendingAdvice` publishes each request's `dueAt`/`signalRef`, letting the agent time its sale to delivery.

**Verdict:** functional within its designed scope (sale pricing, not work orders). No new finding beyond stage 5.

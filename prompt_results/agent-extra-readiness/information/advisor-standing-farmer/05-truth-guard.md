# Stage 5 — Truth guard

**Question:** is the engine's hidden `truth` field absent from every published advice payload, and does any standing path leak it?

**Verdict: PASS (static). No `truth` field is published by the advice or standing paths.**

## Documented intent

- `lat.md/information-programs.md#Advice and rumours` (13, 15): `adviceObservation`'s published form "omits the engine's hidden `truth` field so paid advice cannot reveal ground truth for free"; its band comes from published parameters and the reported value, never the realized noise draw, so `value ± errorBand` cannot algebraically recover truth.
- `lat.md/simulation.md:172–174`: `MIN_ADVICE_ERROR_BAND_MULTIPLIER = 0.15` stops a paid fidelity multiplier from narrowing the band enough to reconstruct truth.

## Source reality (source-verified)

- `src/farmbench/engine/info-network.ts#AdviceObservation` (409–422) publishes `sourceId`, `kind`, `value`, `errorBand`, `accuracy`, `bias`, `conflictOfInterest` — **no `truth`, no noise draw**.
- `adviceObservation` (429–468) computes `value` from `truth`, noise and source bias (444–446), then publishes a rounded 0.25-unit band from `(|bias| + spread) × max(1,|rounded|) × 1.5 × fidelity` (449–458) with fidelity floored at `MIN_ADVICE_ERROR_BAND_MULTIPLIER` (402). The hidden truth value is never returned.
- `src/farmbench/tools/registry/info-advice.ts#get_advice.invoke`: `truth` is computed locally (524–538) and fed only to `adviceObservation` (598) and to pending `groundedValue` (660/678). Published fields are `observation` (800), `errorBandBeforeSensor`/`errorBandAfterSensor` (777–786), `truthObservedAt` (322–324) — a **date**, not the truth value — and `standingBand` (341/792–794), a published reputation band (`reputationBand`, `market-advice.ts:301`).
- `src/farmbench/engine/market-advice.ts#...` delivered `PriceSignal` (387–418) contains `observation`, `truthObservedAt` (395), `standingBand` (417), no `truth`.
- Free advice (`info-advice.ts:389–435`) publishes `lines` (cash prose), `standing` and `appliedWeighting`; the standing path reads only `state.finance`, already public through `get_finance` (`observe.ts:632`). No truth field.
- `get_standing` (`observe.ts:1431–1438`) publishes finance fields, standing band, `reputationReport` and `communityReport`; no truth.

## Live-caller chain (including callers)

- `get_advice.invoke` (`info-advice.ts:239`) ← `adviceObservation` (`info-network.ts:429`) ← pending/ delivered signal path (`market-advice.ts#...`, calls at 381–386). No published payload includes `truth`.
- `get_advice.invoke` ← `standingRating` (379) / `advisorAdvice` (384) — finance-derived only, no truth input.
- `get_standing.invoke` ← `standingRating` (1423), `reputationReport` (1436), `communityReport` (1437).

## Caveats

- Static only: the fixed-seed dispatcher probe was skipped per operator instruction; no runtime payload was re-inspected.
- `standingBand` for `buyer_reputation` is derived directly from a reputation score (`market-advice.ts:293–301`), which is an intentionally published band (`lat.md/community-welfare.md#Counterparty reputation`), not the hidden advice `truth` field.

## What works / what is broken

- Works: the hidden `truth` is never a published field on any advice/standing path; band floors prevent algebraic reconstruction. No fix required.

See the "Passing checks (non-findings)" section in [findings-and-fixes.md](../findings-and-fixes.md#passing-checks-non-findings).

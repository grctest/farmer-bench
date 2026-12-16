# Gate 8 — Valued and refused correctly (barley)

Verdict: **Pass (source-derived; not re-probed).**

- Every outlet consumes one persisted truth: `settledLotPriceCents` (`src/farmbench/engine/market-sale-paths.ts:476`) resolves DON/germination/bruise/moisture and caps malting lots with germination < 95% to `feed`; `CROP_QUALITY_REFUSED` from `cropQualityRefusal`/`saleRefusalFor` (`market-sale-paths.ts:157`).
- `maltingBarleyQuality` (`src/farmbench/engine/crop-quality.ts:1930`) reads the 9–12.5% protein acceptance band; a feed/DON lot can never be paid at the malting price.
- `effectiveGradeForLot` (`src/farmbench/engine/drying.ts:1379`) and `buildSettlementTicket` (`src/farmbench/engine/elevator.ts`) read the same values.
- `barley` is in `CONTRACT_DISCOUNTED_CROPS` (`src/farmbench/engine/timing-curves.ts:1056`): an uncontracted lot takes the 0.8 feed/spot fallback rather than being hard-gated (per the comment at 1053-1055).
- Documented band note: the source acceptance band is 9–12.5%; `lat.md/crops.md:110` repeats it. Any plan-stated 11.5–13.5% band is not current source truth and should be treated as historical drift, not averaged.

Evidence: source-verified / committed-artifact.

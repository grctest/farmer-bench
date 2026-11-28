# Stage 6 — Breeding and lifecycle

Verdict: partial. Evidence: source-verified.

`BREEDING_WINDOWS.cow:36-45` pins 450-day minimum age, BCS 2.5 and 283-day gestation; `advanceHerdGestation:233` runs Night through `livestock-tick.ts:706`; `gestationLossProbability` applies persisted risk; `selectionIndex:237` and `inbreedingCoefficient:258` rank genetics, and sire `sire-beef-001` EPDs birth_weight −1.5 lb, weaning_weight 42, yearling_weight 68, marbling 0.4 are catalog data (`genetics.json:42-50`) consumed by `expressEpd` (`livestock-cohorts.ts:1329`).

Growth curve: 35 kg birth, 250 kg wean, 550 kg market, 650 kg mature, 540 d, FCR 6, replacement 0.15, lifespan 2,920 d (`livestock-growth.ts:99-110`); calibrated baseline matches (`calibrated-livestock.ts:58-63`). Breeding too early fails the age/BCS gate; too late misses the 343-day interval. Source arithmetic fits the horizon, but an in-run calving was not probed (C-F2) and the THI-conception seam is C-F1.

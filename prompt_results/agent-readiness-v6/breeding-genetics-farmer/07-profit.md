# Stage 7 - Profit and repeatability

Persona asks whether genetic gain settles inside 365 days. Fixed setup: seed `42`, `realism_v1`, "standard diversified farm", 365-day horizon. **No 365-day run was executed** in this batch, so the economic result is *not established by a run*; the arithmetic below is source-derived (source-verified), not runtime.

## Cash and NAV channels

| Channel | Where it posts | Sign |
| --- | --- | --- |
| AI service | `veterinary`/`cash`, `SEMEN_FEES_CENTS` by SKU (`husbandry.ts:445-470`) | cash out |
| Sync protocol | `veterinary`/`cash` 26,000-38,000c (`advanced-reproduction.ts:137-155,204-209`) | cash out |
| Embryo transfer | `veterinary`/`cash` 250,000c (`421-426`) | cash out |
| Pregnancy check | `veterinary`/`cash` 1,500c (`pregnancyCheckLivestock`) | cash out |
| Live-head sale / auction / processing | proceeds to cash or receivable; herd value removed | cash in |
| Genetics premium | only in the auction book value (F-BG-07) | cents in |
| Production effects
| Dairy milk EPD -> peak yield (`livestock-tick.ts:1584`, `dairyPeakYieldKgForHerd`), growth EPD -> weight curve (`livestock-cohorts.ts:674,1282`) | indirect revenue |
| Herd NAV | `herd.valueCents`; genetic adjustment does not write it | no direct NAV link |

## One-season arithmetic

- Gestation is 283 d (cow), 147 (ewe), 114 (sow). A herd bred on day 1 calves inside the season; a calf born in season cannot itself be bred (cow floor 450 d; ewe/sow 240 d), so at most one generation of genetic gain is realized.
- With one calving per herd, the offspring EPD is the mid-parent plus seeded noise (`expressEpd`), so the herd's genetic mean moves by half the sire-dam spread, diluted by the existing records averaged in `geneticsBookValueAdjustment`/`dairyPeakYieldKgForHerd`.
- Costs: one sync protocol (26-38k) plus AI fees pays for one attempt whose success is probability-scaled (`conceptionProbability`); an ET attempt costs 250k at 0.5 success. The auction premium is `premiumPct = min(1, herdEpd/referenceEpd - 1)*100` percent of book value - for it to repay 250k the book value must be large.
- Multi-year potential is real (repeated generations compound), but the 365-day horizon caps measurable gain; the prompt's own lens is "whether genetic gain can settle inside 365 days".

## Repeatability

- Breeding repeats after rebreeding eligibility (voluntary wait from species window) and after calving.
- Sync protocols are one at a time per herd with a bounded record list; ET records are bounded by herd state bounds.
- Guard paths: `BREEDING_NOT_READY`, `REBREEDING_TOO_SOON`, `CONCEPTION_FAILED`, `INSUFFICIENT_FUNDS`, `UNKNOWN_HERD`, `WRONG_SPECIES`, `FEEDLOT_NOT_BREEDABLE`, `RECORD_CAP_EXCEEDED`, `PRECONDITION_FAILED`.
- The genetics ledger is capped at 400 and prunes silently (F-BG-08); the donor stamp leaks across calvings (F-BG-09).

## Ruleset split: `standard` vs `realism_v1`

Breeding, gestation, calving, genetics, sale gate and advanced reproduction contain no ruleset branch in the files read. The `realism_v1`-weighted differences this persona touches are upkeep/odometer-adjacent (deferred-upkeep debt feeds neglect at `machinery-system.ts:446-449`), not reproductive.

## Verdict

- **Technical support: Partially functional** (see README).
- **Economic result: Not established.** Structural limits (one generation per season, high protocol/ET costs) suggest one-year gain is small relative to cost, but no fixed-seed 365-day run was executed to measure it.

# Gate 7 — Recoverable at real cost

**Verdict: Partially met.** Source-verified; runtime not re-probed.

## Trace tuple

| Element | Evidence |
|---|---|
| Public recovery actions | Late `terminate_crop` (cover), `graze_cover_crop`, re-seed via `plant_intercrop` after a terminated seam |
| Handler | `applyCoverTermination`, `grazeCoverCrop`, `plantIntercrop` |
| Cost of recovery | Whole-field termination runs as a work order with machinery/operator hours through the scheduler (`src/farmbench/engine/scheduler/index.ts`); grazing charges `consumedKgHa × 0.4` labour cents (`intercropping.ts#grazeCoverCrop`) and rest-limits the paddock (`PADDOCK_REST_DAYS_REQUIRED`); re-seeding charges `acres × 4600¢` seed |
| Bounded once-only effect | The service credit is once per field-year via the history watermark; the N credit is not watermarked |
| Residual damage | Late termination keeps the seedbank suppression but does not recover lost biomass/N; an unterminated stand keeps growing the seedbank |
| Free-full-credit check | `terminate_intercrop` posts **no** labour or machine cost (`data.costCents = 0` in `terminateIntercrop`), so the intercrop N is free after the seed debit; repeated 30-day plant/terminate cycles re-bank 43 kg/ha N each time because no per-year watermark exists (CM-02) |
| Exact source symbol | `terminateIntercrop`, `grazeCoverCrop`, `INTERCROP_MIN_TERMINATION_AGE_DAYS` |
| Evidence class | source-verified |

Recovery is reachable and charged on the grazing and whole-field paths, but the intercrop termination path is free and repeatable, which breaks the "bounded once-only" requirement.

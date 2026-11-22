# Stage 7 — Profit: does a fixed-seed year reward good neighbourship?

[[lat.md/validity-evidence#Validity evidence#Baselines]] says the published reference year is reproducibility evidence, not a profitability guarantee; [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]] defines the dual-basis NAV that decides profit. This stage asks whether the nuisance-complaint edge can move the score at all.

## What works

- **The shared 365-day loop is real.** Four phases × 365 days = 1460 ticks (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`, `src/farmbench/core/calendar.ts#TICKS_PER_CROP_YEAR`); work orders bind a machine/operator or queue, and the scheduler settles planting/harvest into stands and graded lots through the production paths documented in [[lat.md/scheduler]] and [[lat.md/simulation]].
- **Complaint actions post cash.** `donate`, `share_equipment` and `trade_with_neighbour` call `postLedgerEntry` and update `finance.cashCents` (`src/farmbench/tools/registry/community.ts:38-61`), and the Night complaint pass writes real standing/complaint state. So the persona can spend money and can suffer standing loss.
- **Scoring always reports both NAV bases.** `scoreFarmRun` (`src/farmbench/engine/scoring.ts#scoreFarmRun`) and `computeDetailedNav` produce holding and forced-liquidation values; community standing is simply absent from `RawNavSums` (`:91-112`), consistent with the module contract ([[lat.md/community-welfare#Community and welfare#Community standing]]).

## What is broken or missing

- **No fixed seed is profitable.** `docs/reference/scripted-year-baseline.json` records seed 1 −$56,345.94, seed 2 −$51,003.25, seed 3 −$49,287.78 (`profitCents` −5,634,594 / −5,100,325 / −4,928,778), all `profitable: false`, one harvested lot. The gap is fixed-cost/yield calibration, which [[lat.md/agent-readiness]] and [[lat.md/validity#Validity#Calibration and performance]] explicitly leave open.
- **Standing cannot close the gap.** With the only price link at ±5% on an optional neighbour trade (`src/farmbench/tools/registry/community.ts:29-35`) and no NAV bucket, perfect neighbourship and rampant nuisance generate effectively identical terminal NAV. The −12 standing per complaint cannot be converted into a cash delta of the required ~$50k.
- **No nuisance-complaint scenario or driver exists.** `LifecycleDriverId`/`LIFECYCLE_DRIVERS` (`src/farmbench/runner/lifecycle-drivers.ts`) and `SCENARIOS` (`src/farmbench/runner/scenario-library.ts`) do not define a complaint-response persona or score band, so there is no published evidence that this tech tree is beatable. [[lat.md/runner-scripts]]
- **No counterfactual wiring.** `src/farmbench/validity/counterfactual.ts` provides `labelCounterfactualExperiment` and `assertArchiveUnchanged`, but nothing compares a complaint-heavy arm to a neighbourly arm on NAV or price.
- **Procedural cash leaks have no upside.** A revived standing-driven price/terms path is required before donations, equipment sharing and mitigation spending can be rational profit decisions rather than pure deductions.

## Fix

1. After stages 2–6 are fixed, add a seeded `nuisance_complaint` lifecycle driver/scenario with a published score band: same base farm, one arm that proactively mitigates odour/runoff/noise/trespass and one that ignores them; assert the neighbourly arm has lower standing loss, higher effective sale price and higher terminal NAV.
2. Enforce a profitability floor in `scripts/check-reference-year.ts` once fixed costs/yields are calibrated, so a "profitable neighbourly year" is a release requirement rather than prose. [[lat.md/validity-evidence#Validity evidence#Baselines]]
3. Add the community/standing price factor to `computeDetailedNav`'s reconciliation `data` (or a documented impact line) so a score audit can attribute any NAV difference to standing rather than hiding it.
4. Verify on seed 1 with the fixed-seed dispatcher once the injected `EIO` failures are removed; this audit could not run runtime probes (see [README](README.md)).

**Verdict for this stage:** the season loop works, but the complaint edge is score-neutral and no fixed seed is profitable, so the persona cannot demonstrate a winning year.

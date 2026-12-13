# Stage 11 - Profit, invariants and repeatability

Question: reconcile a fixed-seed 365-day year through hiring, per-cut wages/owner labour, overtime, PPE, filings and penalties against the four graded bunch cuts actually booked; then repeat a second season to prove worker state, fatigue, skill and reliability persist. Do not infer crew profitability from a scripted reference or one seed.

## Verdict

**Technical support: Partially functional** (Critical: FCC-03). **Economic result: Not verifiable from source alone.** No runtime was authorized.

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Cut revenue side | Flower bunch lot value at `crop-completion.ts:1528-1554`; sale through florist/direct channels (`flowers.md`, `marketing-channels.md`) | source-verified | Real |
| Cut cost side | Worker pay (labor.ts:285-305), contractor crew booking (harvest-logistics.ts:117-190), PPE (buyPPE), filings (fileLabourFiling), fallback cash charge (crop-completion.ts:1610-1648) | source-verified | Real, duplicated (FCC-07) |
| Ledger balance | Every charge posts a balanced entry through `ledger.ts#postLedgerEntry` | source-verified | Pass |
| NAV/margin includes the cost | Wages and contractor expense are ledger accounts read by NAV/P&L; flower lots are inventory NAV | source-verified | Pass |
| Persistence across the year boundary | Worker state, fatigue, seams and `flowerCutLabour` postings live in `FarmState`; no reset in `tick.ts`/`clock.ts`/`facade.ts` | source-verified | Pass |
| Second season | A new run starts from the opening scenario unless a saved state is restored; within one run the year boundary carries state | source-verified | Structural only |
| Cut labour seam validated | No invariant for `flowerCutLabour` in `engine/state/**` | source-verified | **Fail - FCC-09** |
| Per-cut hours scale with acreage | `flowerCutHoursForAcres` caps at 24 h (`labor.ts:193-197`) on one worker | source-verified | **Fail - FCC-08** |
| Fixed-seed 365-day terminal run | Cannot be established without executing the harness | not re-probed | Not verified |

## Trace

A flower year reconciles as: hire a hand (cost + wage band) and assign `flower_cutter`; buy `cut_gloves`; book a custom harvest crew for each bloom window; book and run the harvest order; each cut mints a graded bunch lot and books per-cut pay; Night settles pay to `wagesPayableCents`; `pay_payroll` releases it. The algebra is balanced, but the labour side is over- and under-charged at once: the contractor crew is paid for 12 h/ac, the worker is paid for up to 24 h total, and if the shift cap refuses, a cash charge replaces the worker pay while the cut still completes.

State is durable: worker records, seams, fatigue and postings are ordinary hashed state with no year-boundary reset, so a second year in the same run carries them. A second season as a separate run does not, unless restored from a snapshot. Profitability cannot be asserted from source; the reference year is explicitly unprofitable on all three seeds and is not evidence about this crew.

## Findings

- **FCC-03 (Critical)**, **FCC-07 (Medium)**, **FCC-08 (Medium)**, **FCC-09 (Low)**.

See [findings-and-fixes.md](./findings-and-fixes.md).

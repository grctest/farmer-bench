# Gate 10 — Repeatable and economical (cherry)

Verdict: **Fail economically; no harness fault identified.** A multi-year run can terminate normally, but the cherry enterprise cannot be entered on the shipped opening and cannot bear inside the audited horizons. Evidence: source-verified; no runtime probe.

Run identity: seed 1, `standard`, `full`, `herd`, `baseline`, `standard`, `pragmatist`, 365 days
(730 for multi-year claims), `realism_v1` where weather seams matter. Runtime **not re-probed**.

## Trace tuple

| Required item | Cherry block evidence |
|---|---|
| Public tool/action and schema | all seven block tools + two reads |
| Registration/availability predicate | always registered; `M/A/E` / `*` |
| Handler | `perennialBlockToolEntries` |
| Engine mutation | establish/care/harvest/sell/dispose/remove |
| Scheduler/Night caller | agronomy Night frost stamp; structure wear; wellbeing reset |
| Persisted state | block, structure, lot, stamps, ledger |
| Observation/alert | status/profile reads, alerts |
| Recovery action | prune/thin/harvest/sell/remove |
| Buyer/disposal gate | grade/lien |
| Ledger/NAV settlement | as Gate 9 |
| Exact source symbol | `PERENNIAL_PROFILES.cherry` (`perennial-blocks.ts:162-177`); `PERENNIAL_RUN_HORIZON_YEARS` 110 |
| Evidence class | source-verified |

## Support cost (separate from viability)

- Establishment (40 ac, open_center): 80,000,000¢; spur_pruned 0.92: 73,600,000¢; pergola 1.18: 94,400,000¢.
- Annual care: prune 1,040,000¢ + thin 1,120,000¢ = 2,160,000¢ per year.
- Owner hours per full year: 2 (prune) + 2 (thin) + 3 (harvest) = 7 h, capped by the daily owner band.
- At first bearing, full-care gross is 40 × 10,000 lb × 90¢ ≈ 36,000,000¢ at factor 1.0, or
  32,000,000–33,000,000¢ at the realistic age-5 factor 0.889–0.917 (US No. 1).

## Economic result

- **Entry cost exceeds available capital.** Opening cash 10,000,000¢ + operating line 5,000,000¢ =
  15,000,000¢; the cheapest establishable block is 35 ac × 2,000,000 = 70,000,000¢. The tool returns
  `INSUFFICIENT_FUNDS` (`perennial-blocks.ts:435-438`). Borrowing is bounded by 60% of eligible
  collateral (`lender.ts:313-341`), far below the gap. Finding C1.
- **No bearing inside 365 or 730 days.** Bearing needs age 5 (`:980-981`); a 730-day run ends at
  year index 1 (max age 2). The first possible harvest is day 1,461+. The engine discloses this
  honestly: `noMonetizationPath` (`tools/registry/perennial-blocks.ts:589`),
  `paybackBeyondHorizon` (669-690), `bearsWithinHorizon: false` (`perennial-blocks.ts:1556-1557`),
  and the payback alert (`observe-alerts.ts:1112-1143`).
- **Even a funded block is a long play.** With establishment 80,000,000¢ and ~32,000,000¢ per
  bearing year, payback is roughly 2.5 bearing years after the five-year wait, i.e. year 8 at the
  earliest; annual care and biennial/low years extend it.
- The only in-horizon cash outcome for a funded block is removal: salvage is the worn structure
  resale (≤ establishment, less 30-day wear), so establish→remove loses the wear and the owner hours,
  never profits.

## Repeatability

- Two seeds cannot change the reachability maths (capital and bearing age are seed-independent).
- The seed-dependent quality noise is bounded to 0.97–1.0, which cannot cross the 0.85 grade floor
  for a full-care first bearing year nor lift a missed-prune year above it.
- No harness fault is expected from the block code: state updates are immutable spreads, ids are
  deterministic, and the only throw-capable helpers (`consumeInventoryQuantity`) are guarded by the
  lot checks before they run.

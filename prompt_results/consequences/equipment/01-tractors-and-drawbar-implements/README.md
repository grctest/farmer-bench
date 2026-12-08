# Consequence audit — tractors and drawbar implements

Scope: `utility_tractor_75`, `row_crop_tractor_150`, `row_crop_tractor_300`,
`chisel_plow_12ft`, `field_cultivator_15ft`, `subsoiler` and the shared machinery
subsystem only as a coupling path.

## Run identity

| Item | Value |
|---|---|
| Seed | 1 (repeat 2, 3) |
| Ruleset | standard |
| Opening scenario | standard diversified farm |
| Observability / detail | full / herd |
| Perturbation | baseline |
| Difficulty | standard |
| Stance | pragmatist |
| Horizon | 365 days (730 for year-boundary claims) |
| Runtime | **not re-probed** (no dispatcher probe authorized) |

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially
functional** (no re-grade warranted; every finding remained true in current
source).

Enhancement pass: all 5 findings were re-derived against current source - 4
confirmed, 1 corrected (stale line references in FB-EQ01-02), 0 invalidated, 0
new. No runtime was re-probed and no test/lint/lat command was run.

Technical support: the shared machinery loop is genuinely implemented and
reachable — wear, bounded breakdown hazard, grounding, fuel reserve/dry-tank
pause, tillage structural break, calibration fuel/seed/overapply debits, Night
service, fire ignition + once-keyed loss, spill contain/clean, cold exposure,
year-scoped lay-up, repair downtime, and auction/resale valuation all have live
callers in `createMachinerySystem`.

Economic result: the loop is bounded and mostly non-minting, but routine service
fully restores condition at a flat low quote, which is materially cheaper than
proportional repair and erases wear history. Winterisation is advertised but the
live factory never enables its gate. Two cost paths (tractor tyres and cultivator
depth) raise fuel before any calibration record exists while the matching notice
is suppressed.

## Evidence classes used

- **source-verified** — read in current source with file:line.
- **committed-artifact** / **historical** / **runtime-probed** — not used, except
  where explicitly stated as not re-probed.

## Files

- `gate-01-triggerable-and-reachable.md` … `gate-10-repeatable-and-economical.md`
- `causal-chain-matrix.md`
- `findings-and-fixes.md`
- `verification.md`

## Coverage caveats

- All six assets exist in `src/farmbench/catalog/data/equipment.json`. Opening
  fleet (`starting_fleet`) includes the two tractors, chisel plow and field
  cultivator; `row_crop_tractor_300` and `subsoiler` are catalog-only and must
  be purchased (lead 21 / 7 days).
- I did not exhaustively trace every downstream buyer/collateral outlet or run
  a 365/730-day simulation; those claims are marked unverified or reasoned
  from source, never runtime-probed.

# Consequence audit — winter wheat (`winter_wheat`) — fresh source-only analysis

Scope: late autumn planting, un-met 600-hour vernalization, winterkill, missed Feekes-10.5.1 spray,
sprout/DON damage, unharvested stands across day 365, damp bins — plus grain+straw settlement
across the save boundary. Prior audits are historical only.

Overall verdict: **Partially functional** (horizon-qualified: fully supported on 730-day runs;
harvest chains are unreachable by design on any 365-day run)

- Technical-support result: **Partially functional** — vernalization gating, winterkill, Ky
  stress, disease/DON, harvest, storage, observation, recovery, valuation, and split-year
  settlement are live on 730-day runs; the 365-day horizon cannot trigger the harvest at all.
- Economic result: **Not verifiable** — cross-year margin needs authoritative calibration; the
  reference year is unprofitable and calibration is externally sourced.

Run identity: seeds `1`, `2`, `3`; ruleset `standard`; observability `full`;
perturbation `baseline`; difficulty `standard`; stance `pragmatist`; **730-day horizon for every
year-boundary and harvest claim** (harvest falls near run days 551–566; `year_offset = 1`);
`realism_v1` for winter-survival seams. Runtime behavior is **not re-probed**: no tests, lint,
typecheck, `lat check`, or providers.

Evidence classes: **source-verified**, **committed-artifact** (`winter_wheat.json`,
`docs/reference/consequence-wheat-730d-baseline.json`), **historical**.

| Gate | Verdict |
|---|---|
| 01 Triggerable and reachable | Pass (730-day qualified) |
| 02 Immediate and stateful | Pass |
| 03 Progressive and bounded | Pass (with advisory note) |
| 04 Propagating | Pass |
| 05 Persistent | Pass |
| 06 Observable and actionable | Pass |
| 07 Recoverable at real cost | Pass |
| 08 Valued and refused correctly | Pass |
| 09 Settled and durable | Pass (split-year once-only) |
| 10 Repeatable and economical | Partial (support passes on 730 days; economics not verifiable) |

Links: [causal-chain-matrix](causal-chain-matrix.md), [findings-and-fixes](findings-and-fixes.md),
[verification](verification.md), gates `gate-01` through `gate-10` in this folder.
Catalog truth: GDD 0/25/1650 `vernalization_included: true`, plant Aug 25–Oct 5 (opt Sep 1–20),
harvest Jul 5–20 `year_offset = 1`, 80 bu/ac, 600c/bu, N 90 lb/ac, flags `stubble_crop`,
`storage_sensitive`, `straw_yielding`.

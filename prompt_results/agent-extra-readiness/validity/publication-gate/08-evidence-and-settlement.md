# Stage 8 - Evidence and settlement over a fixed-seed 365-day year

Does a fixed-seed 365-day year produce observable evidence that publication is
gated, or is the gate cosmetic?

## What the docs promise

- `lat.md/architecture.md#Run lifecycle`: a run moves from catalog load through
  phases, persistence, scoring and archival.
- `lat.md/scoring.md#Rankability and validity gates` (line 59): the V1-V9 gates
  check horizon, fairness, outcome handling, archive integrity and basis
  consistency "before any leaderboard counts".
- `lat.md/glossary.md` (line 13): one crop year is 365 days of four phases,
  1,460 ticks.
- `lat.md/validity-evidence.md#Baselines` (line 11): the committed
  `docs/reference/scripted-year-baseline.json` is reproducibility evidence,
  and all three seeds are unprofitable.

## What the code does

- Horizon: `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` =
  `DAYS_PER_CROP_YEAR` = 365 (`src/farmbench/core/calendar.ts`, line 6), four
  phases a day (`src/farmbench/engine/clock.ts#PHASES`, line 4), 1,460 ticks
  (`core/calendar.ts#TICKS_PER_CROP_YEAR`, line 14). V5 derives its expected
  horizon the same way (`src/farmbench/validity/gates.ts`, 20-22, 939-941).
- Fixed-seed evidence, read from `docs/reference/scripted-year-baseline.json`
  (seed 1, 365 days, `scripted_farm_year`, `allFields: true`): outcome
  `completed`, `profitable: false`, profit -23,045,970 cents, opening NAV
  35,110,638, terminal NAV 12,064,668, final hash
  `362bcd64...df8c8b`. Seeds 2 and 3 are also unprofitable
  (-27,508,202 and -16,597,981). `scripts/check-reference-year.ts` recomputes
  these values and the 120 lens counterfactuals; it does not emit any validity
  gate evidence.
- Settlement: `src/farmbench/engine/scoring.ts#scoreFarmRun` always returns
  both holding and forced-liquidation bases, and
  `src/farmbench/runner/results.ts#buildLeaderboard` (1160-1223) refuses mixed
  provenance identities and, with `{ publication: true }`, a model below
  `MIN_RANKED_ATTEMPTS` (1216-1223). The season report uses that option unless
  `--allow-small-sample` (`src/farmbench/season/cli.ts`, 289).
- No validity report is written into the season report or leaderboard (see
  [07-publication-attempt.md](07-publication-attempt.md)).
  `SeasonReport.validity` is an optional field (`season/reports.ts`, 90) that
  no production caller fills.
- The only run of the publication gate with a real report is the dry-run
  `farmbench publish` CLI, which emits nothing (`cli.ts`, 294-306).

## What works

- The 365-day horizon, four-phase clock and 1,460-tick reference horizon are consistent between the season, the calendar and V5.
- A completed season produces sealed manifests and archives, and the board
  builder enforces one provenance identity and the V10 minimum when asked.
- The committed seed-1 reference attempt is reproducible evidence that a full year runs end to end (unprofitably, as documented).

## What is broken or missing for an AI agent

### PG-01 (Critical) - A fixed-seed year produces no observable validity gate

The year produces a manifest, an archive and a board, but nothing that says
whether V1-V9 passed. The gate is cosmetic from the perspective of the season:
there is no artifact, field or tool response the agent or an operator can observe
that ties the season to a validity verdict. The dashboard's release ladder
exists but has no stored report to read (`src/_elysia/app/src/validity-summary.ts`,
70-74, 544-600), so it renders every gate "not-evaluated".

- Fix: at season close, assemble evidence (see
  [02-evidence-assembly.md](02-evidence-assembly.md)) and persist
  `ValidityReleaseReport` plus the publication decision into `report.json` and
  a sibling `release.json`; keep the season non-publishable when it fails.

### PG-27 (Low) - Profitability is not a gate, and the reference year is unprofitable

No V gate consumes the `profitable` flag or profit cents; V5 checks only ticks,
a finite NAV and `viable` (`src/farmbench/validity/gates.ts#evaluateReference`,
932-946). The committed seed-1 year is -23,045,970 cents
(`docs/reference/scripted-year-baseline.json`). The audit lens is not "is the
farm profitable", but an agent told to run the farm for a year and turn a
profit gets no validity signal about it, and the only committed full-year
evidence is a loss.

- Evidence chain: `src/farmbench/season/cli.ts#runSeasonCli` ->
  `src/farmbench/runner/results.ts#buildLeaderboard` ->
  `src/farmbench/validity/gates.ts#evaluateReference`.
- Fix: if profitability is intended to matter, add it as an explicit scored
  signal or gate input; otherwise document that validity is
  profitability-blind so an agent does not optimize for a gate that does not
  exist.

### PG-16 (Medium) - The season's own evidence collector is not part of settlement

`season evidence` computes archive/exploit/dominance evidence and exits, but
the result is not persisted and not consumed by the report or board
(`src/farmbench/season/cli.ts`, 434-481; `season/reports.ts`, 504-589). The
season can settle and publish while its own evidence command has never run.

- Fix: make the evidence collection part of season close and persist it into
  the validity evidence.

### PG-23 (Low) - The release workflow refuses the audited checkout because the tree is dirty

`scripts/release.ts#readRevision` (394-409) throws
unless `git status --porcelain` is empty. The audited working tree has many
modified and deleted files (for example `.vscode/settings.json`,
`CHANGELOG.md`, `docs/reference/tools.json`), so `farmbench release` would throw
before any gate runs in this environment. This is operational, not a gate bug,
but it means the release path cannot be exercised as-is.

- Fix: run releases from a clean worktree (or a dedicated worktree), and make
  the error message name the dirty paths.

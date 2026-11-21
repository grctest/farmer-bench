# Stage 6 — Coverage

**Question:** Does programme coverage scoring change disease introduction, sale gates, or any economic outcome?

## Intended behavior (lat.md)

`lat.md/livestock-systems.md#Preventive herd health` says `healthProgrammeCoverage` and `dueHealthTasks` "drive agent alerts in `buildObservation`." `lat.md/livestock-systems.md#Disease and health` frames vaccination, treatment and withdrawal as the mechanisms that gate sale. The persona expects a high-coverage, never-sick herd to get a disease/sale advantage over a neglected one.

## What works now

- **Coverage is computed and exposed.** `healthProgrammeCoverage` returns a bounded 0..100 share of tasks that are complete and in date (`src/farmbench/engine/herd-health-programme.ts:295-306`), using `taskIsDue` against absolute day. `get_herd_health_status` returns it as `coveragePct` (`:110`), and due tasks are listed via `dueHealthTasks` (`:260-277`).
- **Coverage/alerts reflect real completion.** Probe: after completing `preg_check`, `fec` and four `vaccinate` runs, `get_herd_health_status` showed those tasks `status:'complete'` with `result`/`lastDoneDay`, while `vaccinate` remained `scheduled` until run. OVERDUE alerts are generated with a severity bump past 30 days (`src/farmbench/engine/herd-health-programme.ts:280-292`) and reach observation (`src/farmbench/engine/observe.ts:915`).
- **Vaccination coverage (a different metric) does affect disease.** `advanceHerdDisease` scales annual infection risk by `1 - min(1, vaccinations.length*0.25)` (`src/farmbench/engine/livestock-disease.ts:56-66`); this is genuine and separate from programme coverage.

## What is broken or missing now

- **PHH-5 (Medium) — programme coverage is cosmetic.** A repo-wide search shows `healthProgrammeCoverage` has exactly one consumer: the read-only `get_herd_health_status` tool (`src/farmbench/tools/registry/herd-health.ts:110`). It does not feed `advanceHerdDisease`, welfare, NAV, or any sale gate. A herd with 100% programme coverage and a herd with no programme but four vaccinations face identical disease risk, because disease uses raw `herd.vaccinations.length`, not programme scores. The persona's "coverage" edge has no economic or mechanical consequence.
- **No programme effect on sale gates.** Sale eligibility is driven by withdrawal (`checkLivestockSaleAllowed`, `src/farmbench/engine/livestock-health.ts:88-132`) and quarantine (`herdQuarantined`, `src/farmbench/engine/livestock-disease.ts:19-21`), neither of which reads `healthProgramme`. A never-vaccinated but treatment-free herd sells identically.
- **"No programme" reports 100% coverage.** `healthProgrammeCoverage` returns `100` when no tasks exist (`:305`), so the alerting/status surface treats total neglect as perfect. A negative result for doing nothing is required for prevention to be distinguishable from omission.
- **PHH-2 overlap — diagnostic results do not change coverage's meaning.** Completing an FEC or SCC task raises the coverage percentage even though the result changes no state; the score rewards clicking the task, not the health outcome.

## Exact fixes

- PHH-5 — Feed `healthProgrammeCoverage` (or a per-pathogen completion flag) into `advanceHerdDisease` in `src/farmbench/engine/livestock-tick.ts:483-496` as an additional risk multiplier, and into a bounded welfare/NAV premium so an in-date programme earns something. Add a paired-seed test showing a fully covered herd has lower realized disease cost than an uncovered one. Cite from `lat.md/livestock-systems.md#Preventive herd health`.
- Make `healthProgrammeCoverage` return `0`/`null` when no programme exists so "no care" is not scored as perfect.
- Gate sales on a `herdHealthCertificate` derived from programme completion for high-value species, or at minimum surface coverage in `get_herd_status` so buyers/compliance can read it; keep the effect bounded to avoid a new exploit.
- Require a task's result to be non-abnormal before it counts toward coverage, so coverage reflects health outcomes rather than task clicks.

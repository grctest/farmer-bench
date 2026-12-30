# 08 — Evidence and settlement

## Scope

Does a fixed-seed 365-day year produce observable evidence that truncation and sorting stay honest, or is the mechanic cosmetic?

## What works

- Truncation and sorting are **live** in the real dispatcher path: the observation is rebuilt every read (`get_observation`, `buildDayPrompt`), re-sliced to ≤100 and re-sorted; `noticesDropped` and `actionableNotices` are published on the same object as `noticeCount`.
- The mechanic is **not cosmetic** for the agent: the seed-1 natural probe (`end_phase` only) reached 103 notices by day 23, showed exactly 100 sorted ids, and reported `noticesDropped: 3`. The cap is binding well before the end of a year.
- Settlement is unaffected: `NoticeObservation` is an advisory view (`settlementInput` is not part of the notice record) and the cap never edits state. The audit's honesty requirement is about what the agent is told, and at observation level the count reconciles exactly (`noticeCount = notices.length + noticesDropped`).

## What is not evidenced

- The committed seed-1 artifacts do **not** carry notice telemetry: `docs/reference/scripted-year-baseline.json` (`days: 365`, `seeds: ["1","2","3"]`) includes outcome/NAV/profit/hash only, and `realism/bench/bench.json` records tick timings and a final state hash. They confirm a seed-1 year runs, but cannot evidence notice-cap behaviour.
- A full 365-day live dispatcher run was not executed (hours of simulated time; ~10 s+ per simulated day). Day 23 is the deepest natural point run here; the year-scale figure `~1,500 notices, ~1,400 dropped` is an extrapolation from the measured ~4.1 notices/day, explicitly labelled as such in [verification.md](verification.md).
- At the provider prompt layer the accounting is **not** honest: the 25-trim leaves `noticesDropped` stale and omits `noticesShown`, so the agent's prompt can understate the number of dropped notices by a factor of 3.5 (30 reported vs 105 actual in the burst probe).

## Verdict for this stage

**Live and observable; honest at the observation contract, dishonest at the prompt contract.** The 365-day evidence is partial by necessity (short fixed-seed probe + committed artifact + source trace), and the one defect to fix before calling the slice end-to-end honest is the prompt trim accounting in `src/farmbench/providers/prompt.ts:725-729`.

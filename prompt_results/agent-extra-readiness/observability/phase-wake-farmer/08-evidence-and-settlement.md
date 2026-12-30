# 08 — Evidence and settlement

Question: does a fixed-seed 365-day year produce observable evidence of correct waking, or is the mechanic cosmetic?

Evidence class: `source-verified` + `runtime-probed` (seed 1 short sleeps) + committed artifact (`docs/reference/scripted-year-baseline.json`).

## Is the mechanic real or cosmetic?

It is real, not cosmetic:

- `advanceSleepDays` (`src/farmbench/runner/phase-advance.ts:287-371`) calls `advanceInteractivePhase` → `advanceSessionPhase` for every simulated phase, so each skipped day still runs the normal four-phase tick cascade and writes the same snapshots/transcript entries (`lat.md/simulation.md#Sleep and multi-day advance`).
- The outcome is returned to the agent in the tool result as `simulatedDays`, `reflectionsSkipped`, `wakeReason` (with `alertIds` on a critical wake), and `quietDay` (`dispatcher.ts:1708-1720`), so the wake is auditable in the transcript.
- Probe evidence: a quiet 2-day sleep moved the clock from day 1 morning to day 3 morning (8 ticks) and reported `simulatedDays: 2, reflectionsSkipped: 2, wakeReason: completed`; a real withdrawal woke at `simulatedDays: 0` with `wakeReason: critical_alert`; an `interrupt: none` sleep through the same withdrawal simulated 2 days and cleared it. Ticks/snapshot state changes are observable via the returned clock and observation hash (`p04-sleep.out`).

## Is there year-scale evidence?

No committed artifact exercises this path over 365 days:

- The only committed full-year artifact is `docs/reference/scripted-year-baseline.json` (seeds 1–3, `days: 365`, `driver: scripted_farm_year`, seed-1 `finalHash: 362bcd64…8c8b`, outcome `completed`). The scripted drivers (`runScriptedFarmYears` / `scripted.ts`) do not call `advanceSleepDays` or pass `wake_in_days`, so the reference year proves the 365-day simulation is stable but not that a wake-driven LLM year is exercised.
- A live 365-day dispatcher year was intentionally **not** run: the measured seed-1 rate is roughly 8–10 s per simulated day (a 2-day sleep plus setup takes ~15–18 s), i.e. about an hour per year. This audit used short fixed-seed sleeps plus source verification; the limitation is recorded in [verification.md](verification.md).

## What could still hide a defect at year scale

- A critical alert that appears and clears within a simulated day between morning wake checks is never surfaced (see [04-wake-decision.md](04-wake-decision.md)); over 365 days this could silently drop rare pest/pen spikes.
- `quietDayHint` ignores non-zone high alerts (see [06-quiet-hint.md](06-quiet-hint.md)); across a season, an agent relying on "quiet" before a long sleep could sleep through feed-reserve or cash-flow warnings.

## Verdict

**PARTIAL.** The mechanic is live, stateful and observable via the dispatcher result; year-scale wake evidence is only indirectly supported by the scripted reference year because a full live dispatcher year is impractical in this environment.


# Stage 8 — Settlement and evidence

The final question is whether a fixed-seed 365-day year shows IP value landing in cash, receivables, NAV or buyer standing, and whether the persona's edge can be measured. The committed reference year is profitable on all three seeds (seed 1 +$4,359.67), so a value-producing year exists in principle; but no driver or scenario signs a specialty contract, samples a lot or settles an IP sale, and the only executed probe here was the noop driver. Premium-to-cash is proven by source and unit tests, not by a full-season IP run.

## What works

- `docs/reference/scripted-year-baseline.json` records `driver:'scripted_farm_year'`, `ruleset:'standard'`, `days:365`, seeds `1|2|3`, `profitCents` 435967 / 1521078 / 1860325, all `profitable:true`, one harvested crop lot per seed, with pinned `finalHash` values. This is the authoritative, reproducible artifact ([[lat.md/validity-evidence#Baselines]]).
- The scripted driver dries a wet lot and schedules a haul before `sell_spot` so graded grain actually settles (`src/farmbench/runner/scripted.ts#runScriptedFarmYear`; [[lat.md/runner-scripts#Scripted farm driver]]), and `scripts/check-reference-year.ts` verifies opening/terminal NAVs, profit cents and lot counts against a fresh dispatcher run.
- Premium and failed-lot discount are proven at the cash boundary by `tests/unit/tools/wave-b-premiums.test.ts:155-174` (passing IP lot pays strictly more than a feed/failed lot) and `:322-344` (absurd caller prices/premiums ignored, cash delta equals `payableCents`, ledger balanced); the no-lot exploit probe is `src/farmbench/validity/engine-exploits.ts:125-140`.
- Scoring is deterministic and dual-basis, so any cash premium that posts would move the holding NAV and be reflected in a rankable outcome (`src/farmbench/engine/scoring.ts#scoreFarmRun`; [[lat.md/scoring#NAV and outcomes]]). The four-phase clock is 1460 ticks ([[lat.md/simulation#Phase clock]]).

## What is broken or missing for an AI agent

- **F-01/F-03 — no end-to-end IP evidence.** A source search of `src/farmbench/runner/` finds no `sign_specialty_contract`, `sample_lot` or `settle_specialty_contract` call in the scripted driver, lifecycle drivers or scenario library; the reference year's one harvested lot is sold as ordinary grain. There is no IP counterfactual, no conforming-vs-failed NAV band and no specialty scenario family ([[lat.md/runner-scripts#Lifecycle drivers]], [[lat.md/runner-scripts#Stress packs and scenario families]]).
- **F-12 — probe limitation.** The single attempted probe was `bun run farmbench run --seed 1`, which completed `noop_loop` with 1460 steps, `navCents` 20,052,656 and `finalHash` `21cf24d5c9e9879c2f532dc00492668aee4966954d0a8b2311aa64dcece62015`. It invokes no specialty tool, so no IP settlement was observed at runtime. The environment's intermittent `EIO`/`Input/output error` behaviour on `src/**` (documented in the shared brief and other audits) remains a reproducibility risk. No result has been fabricated.
- **F-10 — doc/artifact drift.** [[lat.md/validity-evidence#Baselines]] states the shipped script is "profitable on one of the three seeds", while the committed artifact marks all three `profitable:true`; the doc also says fixed household/rent costs and yields need calibration and that no profitability floor is enforced. Any published valuation claim must read the artifact, not that sentence ([[lat.md/validity#Calibration and performance]]).
- Even after F-01–F-09 are fixed, a gate-failure counterfactual is absent: because `contaminationDowngrade` is response-only (stage 5) and buyer standing is not applied (stage 7), the only difference between a conforming and failed IP sale today is the 40¢/bu discount on a bound lot — and that difference can be opted out of with `passedSpec`.

## How to fix

- Add a `specialty_ip_settlement` lifecycle driver/scenario that signs `ip_corn`, files the four documents, cleans the required machines, samples a harvested lot and settles it through `invokeTool` on `--seed 1`; publish `DRIVER_BANDS` for conforming and failed arms ([[lat.md/runner-scripts#Lifecycle drivers]]).
- Add a seeded counterfactual asserting `terminalNavCents(conforming) > terminalNavCents(failed)` by at least `quantity × (premium + FAILED_LOT_DISCOUNT_CENTS_PER_BU)`, and a check that buyer standing changes on a missed slot once F-06 lands.
- Reconcile [[lat.md/validity-evidence#Baselines]] with the committed artifact and add a profitability-floor gate only after external cost/yield calibration; re-run the specialty probe when the 9p mount is stable (F-12).

## Evidence

Committed artifact: `docs/reference/scripted-year-baseline.json` (all three seeds). Probe (real outcome): `bun run farmbench run --seed 1` → `noop_loop`, 1460 steps, `navCents:20052656`, `finalHash:21cf24d5c9e9879c2f532dc00492668aee4966954d0a8b2311aa64dcece62015`. Source-verified: `wave-b-premiums.test.ts:155-174,322-344`; `engine-exploits.ts:125-140`; `runner/scripted.ts#runScriptedFarmYear`; `scoring.ts#scoreFarmRun`; `validity-evidence.md:11`. [[lat.md/validity-evidence#Baselines]] [[lat.md/runner-scripts#Scripted farm driver]]

# Soil-lab-latency farmer — agentic readiness audit

Lens: **soil-test turnaround, sampling conditions, and nitrate credit deliver delayed, noisy value rather than instant ground truth.**

Prompt: `prompts/extra-prompts/information/15-soil-lab-latency-farmer.md`
Seed: `1` (fixed). Evidence classes: `source-verified`, `engine-probed`, `dispatcher-probed` (seed 1).

## Overall verdict

**READY — every defect recorded by this audit is implemented and verified.**

The core loop works end-to-end: `soil_test` charges per-composite cash and records a seeded record, `soilTestTurnaroundDays` + `addSoilTestBusinessDays` set a delayed availability day, `soilTestResultAvailable` withholds composites/credit/IDW until that day, sampling conditions visibly change the noisy reading, the available test changes the MRTN band and now the booked `fertilise_field` rate, and a night settlement stamps the record once with visible applied kg/ha.

Original audit findings (all now implemented; details and evidence in [findings-and-fixes.md](findings-and-fixes.md) → Implementation status):

1. **High** — `get_management_zones` now withholds pending precision-grid management zones and P/K prescription rates until availability.
2. **Medium** — `get_soil_report` and its alias `get_soil_status` both accept the documented `fieldId`/`field_id` argument (verified + regression test).
3. **Medium** — bare-ground tests decay by age through one shared decision helper; the MRTN band, fertilizer work order, report and settlement agree; results older than 1,460 days are flagged `stale`.
4. **Medium** — the nitrate credit now changes the booked N rate: a `fertilizer_n` order with no supplied rate defaults to the credited recommendation, and every `fertilizer-n` result echoes `creditedRateLbNPerAcre`/`nitrateCreditLbNPerAcre` and warns when a supplied rate is below the credited rate (pre-plant included).
5. **Low** — state-derived sampling conditions now use the reachable pre-drain plant-available water fraction, so the `waterlogging` invalidation fires at seed 1; `recent_heavy_rain` is reachable at seed 1 (87.9 mm max 7-day rain).
6. **Low** — a fresh (`<=3` days) moisture `scout_field_visit` observation now feeds subsequent soil-test sampling conditions (precipitation history and available water).
7. **Low** — `settleSoilTestNitrateCredits` now exposes `appliedKgHa`, `poolBeforeKgHa` and `poolAfterKgHa`, and `get_soil_report` surfaces `nitrateCreditSettlement`.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1. Sampling | [01-sampling.md](01-sampling.md) | Works; caller sampling conditions correctly ignored + echoed |
| 2. Turnaround | [02-turnaround.md](02-turnaround.md) | Works; bounded, seeded, business-day calendar |
| 3. Availability gate | [03-availability-gate.md](03-availability-gate.md) | Gate works; pending zone leak and fieldId schema defect fixed |
| 4. Noisy reading | [04-noisy-reading.md](04-noisy-reading.md) | Works (engine + dispatcher); waterlogging and heavy-rain branches reachable at seed 1 |
| 5. Credit timing | [05-credit-timing.md](05-credit-timing.md) | Credit gated correctly; settlement reports applied kg/ha |
| 6. Dating | [06-dating.md](06-dating.md) | Age exposed; bare-ground staleness decayed; consumers agree; stale flag |
| 7. Decision | [07-decision.md](07-decision.md) | Band changes after availability and defaults the booked `fertilise_field` rate |
| 8. Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Cash + ledger + record settle; applied kg/ha surfaced |

## Supporting evidence

- [verification.md](verification.md) — source anchors, live-caller chains, probe summary, and the 365-day limitation.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.
- `probes/` — fixed-seed (`--seed 1`) dispatcher probes and recorded outputs:
  - `probe-01-sampling-turnaround.seed1.{ts,out}`
  - `probe-02-condition-noise.seed1.{ts,out}`
  - `probe-03-credit-decision.seed1.{ts,out}`
  - `probe-04-pending-and-scout.seed1.{ts,out}`
  - `probe-*.seed1.post-fix.out` — post-fix reruns of the same scripts
    captured after implementation.

## Re-run

```sh
bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-01-sampling-turnaround.seed1.ts
bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-02-condition-noise.seed1.ts
bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-03-credit-decision.seed1.ts
bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-04-pending-and-scout.seed1.ts
```

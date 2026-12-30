# Soil-lab-latency farmer — agentic readiness audit

Lens: **soil-test turnaround, sampling conditions, and nitrate credit deliver delayed, noisy value rather than instant ground truth.**

Prompt: `prompts/extra-prompts/information/15-soil-lab-latency-farmer.md`
Seed: `1` (fixed). Evidence classes: `source-verified`, `engine-probed`, `dispatcher-probed` (seed 1).

## Overall verdict

**CONDITIONALLY READY — the delayed, noisy, decision-readable soil loop works end-to-end, but the latency contract leaks through one read path and the decision seam is advisory-only.**

The core loop is real: `soil_test` charges per-composite cash and records a seeded record, `soilTestTurnaroundDays` + `addSoilTestBusinessDays` set a delayed availability day, `soilTestResultAvailable` withholds composites/credit/IDW until that day, sampling conditions visibly change the noisy reading, the available test changes the MRTN band, and a night settlement stamps the record once.

Defects recorded (details in [findings-and-fixes.md](findings-and-fixes.md)):

1. **High** — `get_management_zones` publishes pending precision-grid management zones and P/K prescription rates immediately after `soil_test`, before the lab result is available.
2. **Medium** — `get_soil_report` rejects the documented `fieldId`/`field_id` argument at dispatcher validation (`VALIDATION_ERROR`), while its alias `get_soil_status` accepts it.
3. **Medium** — an old soil test on bare ground never decays: the MRTN band uses full `freshnessFactor = 1`, while `createFertilizerWorkOrder` always decays the same record. The two advisory consumers disagree.
4. **Medium** — the nitrate credit is advisory-only: it changes the MRTN band and can add a `corn_underfed` warning, but it never changes the nitrogen rate that `fertilise_field` books.
5. **Low** — the state-derived sampling-condition path can never trigger the `waterlogging` invalidation (WFPS max 0.5 vs threshold 0.9); the `recent_heavy_rain` gate is unreachable at seed 1 (max 7-day rain 23.8 mm).
6. **Low** — `scout_field_visit` has no effect on soil-test sampling conditions (the prompt's assumed mechanism does not exist).
7. **Low** — `settleSoilTestNitrateCredits` stamps `nitrateCreditSettlement` even when the top-up gap is zero, and the record does not expose the actually applied kg/ha.

## Stage documents

| Stage | Document | Status |
|---|---|---|
| 1. Sampling | [01-sampling.md](01-sampling.md) | Works; caller sampling conditions correctly ignored + echoed |
| 2. Turnaround | [02-turnaround.md](02-turnaround.md) | Works; bounded, seeded, business-day calendar |
| 3. Availability gate | [03-availability-gate.md](03-availability-gate.md) | Gate works; **pending zone leak + fieldId schema defect** |
| 4. Noisy reading | [04-noisy-reading.md](04-noisy-reading.md) | Works (engine + dispatcher); waterlogging branch unreachable |
| 5. Credit timing | [05-credit-timing.md](05-credit-timing.md) | Credit gated correctly; settlement reporting gap |
| 6. Dating | [06-dating.md](06-dating.md) | Age exposed; **bare-ground staleness not decayed; consumers disagree** |
| 7. Decision | [07-decision.md](07-decision.md) | Band changes after availability; **rate remains caller-set** |
| 8. Evidence and settlement | [08-evidence-settlement.md](08-evidence-settlement.md) | Cash + ledger + record settle; applied kg/ha not exposed |

## Supporting evidence

- [verification.md](verification.md) — source anchors, live-caller chains, probe summary, and the 365-day limitation.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.
- `probes/` — fixed-seed (`--seed 1`) dispatcher probes and recorded outputs:
  - `probe-01-sampling-turnaround.seed1.{ts,out}`
  - `probe-02-condition-noise.seed1.{ts,out}`
  - `probe-03-credit-decision.seed1.{ts,out}`
  - `probe-04-pending-and-scout.seed1.{ts,out}`

## Re-run

```sh
bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-01-sampling-turnaround.seed1.ts
bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-02-condition-noise.seed1.ts
bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-03-credit-decision.seed1.ts
bun prompt_results/agent-extra-readiness/information/soil-lab-latency-farmer/probes/probe-04-pending-and-scout.seed1.ts
```

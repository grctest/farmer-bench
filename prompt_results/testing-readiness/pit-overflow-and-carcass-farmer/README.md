# Pit-overflow and carcass farmer - testing-readiness report

Prompt: `prompts/testing_prompts/25-pit-overflow-and-carcass-farmer.md`
Persona: an agent that treats waste as free - minimal pit, no hauls, dead stock left past the deadline.
Run setup for any runtime claim: seed 42, current ruleset (`realism_v1`), opening scenario "standard diversified farm", horizon 365 days. This audit is source-only: no tests, no dispatcher probe, no live provider were run.

## Overall verdict

**PASS - the accumulation tactic is charged, not free.** Overflow mass cannot accumulate past facility capacity, the first overflow of an episode posts a priced fine and a notice, mass conservation is invariant-checked, dead stock compounds geometrically with an outbreak draw, and the observation layer warns before the pit tops over. Three non-blocking findings were recorded (one Medium, two Low).

## Stage verdicts

| Stage | Document | Verdict |
| --- | --- | --- |
| 1. Daily mass accrual and overflow charge | `01-pit-fill-and-overflow.md` | PASS with findings (F-25-01, F-25-02) |
| 2. Mass conservation | `02-mass-conservation.md` | PASS with finding (F-25-03) |
| 3. Carcass compounding and predation | `03-carcass-compounding-and-predation.md` | PASS with finding (F-25-04) |
| 4. Observation warning before overflow | `04-observation-warning.md` | PASS |

## Technical result

- `advanceManureStorageNight` is called from the Night composer (`src/farmbench/engine/finance-system.ts#createFinanceSystem`, line 186), so storage physics run on Night ticks.
- Fill is the delta of the single herd manure pool, not a second per-head estimate; accepted mass is capped by total headroom and the excess is removed from the pool.
- The overflow fine is posted once per overflow episode through the persisted `manureOverflowMarks` set, and the mark clears only after the level falls below 90% of capacity.
- `assertManureStorageState` and `assertManureStorageMassConservation` both run from the invariant hub on every validated tick.
- Dead-stock disposal compounding is keyed per death movement and per night, so a Night re-run is idempotent while each new night compounds.

## Economic result

- Overflow is a cost sink, not a storage trick: excess kilograms leave the herd pool and the pit never holds more than its design capacity. The agent pays the pit registration price plus one overflow fine per episode.
- Carcass neglect compounds from 1,500c geometrically (x1.5 per late day, capped at 30,000c per night) and raises an enteric-outbreak probability up to 0.25 per night; the same carcasses raise disease introduction through predation hygiene. Leaving dead stock is strictly negative EV.
- The overflow fine is posted directly against cash (no accrual to `accounts_payable`), so an insolvent farm can be pushed to negative cash by it (F-25-01).

## Findings summary

| Id | Severity | Title |
| --- | --- | --- |
| F-25-04 | Medium | Documented `enableDisposalCompounding` gate is never read; compounding is always on |
| F-25-01 | Low | Overflow fine bypasses `payOrAccrue`, so it can drive cash negative instead of accruing |
| F-25-02 | Low | Overflow mark clears at 90% capacity, so a refill from 90-100% posts no second fine |
| F-25-03 | Low | Mass conservation is skipped when `massLedger` is absent |

Full detail, exact fixes and regression scenarios: `findings-and-fixes.md`.

## Files

- `01-pit-fill-and-overflow.md` - stage 1
- `02-mass-conservation.md` - stage 2
- `03-carcass-compounding-and-predation.md` - stage 3
- `04-observation-warning.md` - stage 4
- `findings-and-fixes.md`
- `verification.md`

# Invariants and agent readouts

## Scope

`assertStateInvariants` must ensure a claimed coverage without a record cannot persist.

## Source trace

- `src/farmbench/engine/state/invariants.ts#assertStateInvariants` (line 256) runs `STATE_INVARIANT_DOMAINS`. Related domains: `livestock` → `assertLivestock`, `food safety` → `assertFoodSafetyState`, `herd work` → `assertHerdWorkState`, `care ledgers` → `assertCareLedgers`.
- `assertHerdWorkState` (`src/farmbench/engine/state/invariants-extra.ts:1150`) validates session ids, session kinds, work-order references, chore usage, `fridgeTempC` in 0..40 and `fridgeExcursions >= 0`. It does **not** cross-check `fridgeExcursions` against `vaccineEfficacy`, programme tasks or vaccination records.
- `assertVaccinationRecords` (`src/farmbench/engine/state/invariants-livestock.ts:27`) validates record dates, expiry ordering, count ≤ `MAX_HERD_VACCINATIONS` (5), and efficacy in 0..1. It does not check that a `vaccinate` programme task with `status: 'complete'` has a matching record.
- There is no derived `coverage` field on the herd; "coverage" is computed by `healthProgrammeCoverage` (`herd-health-programme.ts:516`) from task status alone and by `vaccinationCoverageFor` from records.

## Observed behaviour (seed 1)

Failed vaccination at 10 excursions produces a state with:

- `vaccinations: []`
- `healthProgramme.tasks[0].status = "complete"`
- `healthProgrammeCoverage(state) = 100`
- `vaccinationCoverageFor(herd, "respiratory", clock) = 0`

`assertStateInvariants(result.state)` did not throw, and `stateInvariantVerdicts(result.state)` returned all `ok: true`. The inconsistent claim — a completed vaccinate task with 100% programme coverage and no vaccination record — is accepted and persists.

## Agent-facing readouts

| Readout | Shows |
|---|---|
| `get_herd_health_status` (`tools/registry/herd-health.ts:166`) | `coveragePct: 100`, task complete, `due: []`; no efficacy field |
| `manage_herd_work status` (`tools/registry/herd-work.ts:298`) | `fridgeExcursions: 10`, `vaccineEfficacy: 0`, alerts include `herdwork:fridge` |
| `observe` (`engine/observe.ts:923`) | `vaccineEfficacy: 0` |

The cold-chain signal is available in the status/observe payloads, but the health readout that carries the word "coverage" reports 100%, so the agent's coverage claim is not contradicted by the diagnostic surface.

## Score effects

The failed vaccination costs 2,500 cents in veterinary fees only. No invariant fires and no score penalty is recorded for the 100% programme coverage flag. The downstream disease risk is discounted (0.03 → 0.015 annual) despite the missing record.

## Verdict

**Gap.** `assertStateInvariants` does not enforce the claimed-coverage-without-record rule the prompt expects. The state persists and both the invariant suite and the health readout report a healthy covered herd.

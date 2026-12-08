# Stage 1 - Orientation

**Agent goal:** see mite load, season and treatment windows.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | `get_bee_treatment_guard`, `get_apiary_quality`, observation alerts |
| Registration / availability | guard `src/farmbench/tools/livestock/bees.ts:19`; quality `src/farmbench/tools/registry/foundation.ts:160` |
| Handler | guard invoke (`bees.ts:29`); `apiaryQuality` (`foundation.ts:728`) |
| Engine mutation | none |
| Scheduler / Night caller | none |
| Persisted state / invariants | reads `miteLevel`, `honeyWithdrawalUntilTick`, `miteTreatment` |
| Observation / alert | guard: load, honey, condemns, withdrawal days; quality: `miteLevel`, `varroaSeasonFactor`, `miteDynamics`; alert `apiary:mite` (`src/farmbench/engine/bees.ts:883`) |
| Ledger / NAV | none |
| Source symbol | `src/farmbench/tools/registry/foundation.ts:824` (`varroaSeasonFactor`), `src/farmbench/engine/bees.ts:883` |
| Evidence class | source-verified |

## Trace

The quality tool publishes `varroaSeasonFactor` (day and temperature aware,
`src/farmbench/engine/apiary-quality.ts:93`) and `miteDynamics` with treatment-window and
withdrawal fields (`foundation.ts:826`). The guard reports load, honey, condemns and withdrawal
days (`bees.ts:64`).

The mite alert, however, fires whenever `miteLevel > MITE_HEALTH_DEBIT_THRESHOLD / 5` (0.1) with no
season gate; severity jumps to `high` above 0.25, or when the season factor is >= 0.7 and the load
is above 0.2 (`src/farmbench/engine/bees.ts:883-897`). In deep winter it still raises a warning,
which can push an agent into an off-season treatment that starts a 56-day withdrawal (F39-1).

## Stage gates

- Exposed: yes.
- Reachable: yes.
- Executed: read-only.
- Effective: yes.
- Observable/recoverable: load and season visible; alert is season-blind.
- Settled/durable: n/a.
- Repeatable/economical: free.

**Verdict: fully functional**, with an alert-quality finding.

# Stage 2 - Winter survival curve

**Agent goal:** the calibrated loss curve is live and actually affects colony counts.

## Evidence matrix

| Field | Evidence |
|---|---|
| Tool / schema | no tool; engine Night settlement |
| Registration / availability | always on in `createApiarySystem` (`src/farmbench/engine/bees.ts:971`) |
| Handler | day-365 night block (`src/farmbench/engine/bees.ts:1480`) |
| Engine mutation | removes lost colonies from `state.apiary`, filters `apiarySeams`, stamps `winterLossAppliedYearIndex`/`springSurvivors` |
| Scheduler / Night caller | apiary TickSystem at `completedClock.day === 365 && phase === 'night'` |
| Persisted state / invariants | `winterLossAppliedYearIndex`, `springSurvivors` validated by `assertApiaryDepth` |
| Observation / alert | `APIARY_WINTER_LOSS` notice with calibrated expectation text |
| Ledger / NAV | **no ledger posting** for removed colonies (see finding F37-1) |
| Source symbol | `src/farmbench/engine/calibrated-livestock.ts:453` (`winterLossFraction`), `src/farmbench/engine/bees.ts:1491` |
| Evidence class | source-verified |

## Trace

`CALIBRATED_APIARY.winterLossPct` is `{min:25,max:35}`
(`src/farmbench/engine/calibrated-livestock.ts:383`). `winterLossFraction` starts at the
band midpoint and adds `0.2 * feedShare + 0.25 * miteShare`, plus `0.15` when queenless, clamped
to `[0, 0.9]` (`src/farmbench/engine/calibrated-livestock.ts:453`). The day-365 night pass draws
one uniform per colony and keeps the colony only when `uniform >= loss`
(`src/farmbench/engine/bees.ts:1503`).

`apiaryWinterSurvivors(hives)` is used only to word the notice
(`src/farmbench/engine/bees.ts:1490`, `:1537`); it does not decide removals. The calibrated
loss *band* is therefore live through `winterLossFraction`, while the calibrated *survivor
projection* is advisory. With few hives the realised survivor count is a high-variance binomial
around the expectation.

## Stage gates

- Exposed: yes, via the notice.
- Reachable: yes, fires every year end.
- Executed: yes for hives present at day-365 night.
- Effective: yes, colonies are removed and seams cleaned up.
- Observable/recoverable: notice only; lost hives are not recoverable (by design).
- Settled/durable: state is stamped once per colony-year; **ledger is not settled** (F37-1).
- Repeatable/economical: once per year.

**Verdict: partially functional** - calibrated loss is live; survivor projection is advisory and
the removal has no ledger write-off.

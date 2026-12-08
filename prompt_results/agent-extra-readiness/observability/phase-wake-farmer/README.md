# The phase-wake farmer

Audit of the narrow slice: **multi-day sleep wakes only for configured critical alerts.**

- Prompt: `prompts/extra-prompts/observability/07-phase-wake-farmer.md`
- Fixed setup: seed 42 (probe would use `--seed 1`), current ruleset, opening scenario "standard diversified farm", horizon 365 days.
- Runtime: **not re-probed** (no dispatcher probe; no `bun test`/check chain/`lat` CLI). Evidence is source-verified.

## Overall verdict

**Partially functional.** The wake helpers are live and correctly consulted by the multi-day sleep path: `interrupt:'critical'` wakes for critical zone/pen alerts or an active withdrawal, `interrupt:'none'` never wakes, and single-phase sleeps never consult the list. The gaps are breadth: the `critical` interrupt covers only zone/pen/withdrawal alerts, and `quietDayHint` only inspects zone alerts, so a high-severity non-zone alert can coexist with a "Quiet day" hint.

**Enhancement pass:** original verdict -> enhanced verdict: Partially functional -> Partially functional (unchanged). Counts: 3 confirmed / 1 corrected / 0 invalidated / 1 new. The corrected finding is F07-3 (the canonical terminal-status constant moved to `observe-views.ts:31` and now has a third copy in `phase-advance.ts:32`); the new finding is NEW-01 (`wake_in_days: 1` is advertised as a one-day sleep but is a single phase advance). Runtime not re-probed.

## Technical vs economic result

- **Technical:** wake wiring is real, not cosmetic; the filter is narrower than an agent would infer from "critical".
- **Economic:** out of scope for this lens; not re-probed.

## Document index

| File | Stage (prompt §3) |
|---|---|
| [stage-01-tool-exposure.md](./stage-01-tool-exposure.md) | 1 Tool exposure |
| [stage-02-critical-ids.md](./stage-02-critical-ids.md) | 2 Critical ids |
| [stage-03-zone-wake-alerts.md](./stage-03-zone-wake-alerts.md) | 3 Zone wake alerts |
| [stage-04-wake-decision.md](./stage-04-wake-decision.md) | 4 Wake decision |
| [stage-05-interrupt-modes.md](./stage-05-interrupt-modes.md) | 5 Interrupt modes |
| [stage-06-quiet-hint.md](./stage-06-quiet-hint.md) | 6 Quiet hint |
| [stage-07-action.md](./stage-07-action.md) | 7 Action |
| [stage-08-evidence-settlement.md](./stage-08-evidence-settlement.md) | 8 Evidence and settlement |
| [findings-and-fixes.md](./findings-and-fixes.md) | Severity-ranked findings |
| [verification.md](./verification.md) | Evidence, queries, limits |

## Design sources

- `lat.md/runner-internals.md#Phase control and reflection` (lines 15-21): `parseSleepRequest`, `criticalAlertIds`, `MAX_END_DAY_TRANSITIONS`.
- `lat.md/engine-support.md#Zones and spatial readers` (lines 67-73): `shouldWakeEarlyForAlerts` and `quietDayHint` semantics.

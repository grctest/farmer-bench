# Four-phase-clock farmer

Audit lens: a crop year advances exactly 1460 ticks in canonical system order, through the
public tool surface and the 365-day season.

Fixed evidence setup (audit brief): seed 42, current ruleset (`realism_v1`), opening scenario
"standard diversified farm", horizon 365 days. The prompt persona suggests `--seed 1`; no
dispatcher probe was run in this audit (not authorized), so every finding below is
source-verified at `file:line` rather than runtime-probed. Runtime is marked **not re-probed**.

## Overall verdict

**Partially functional.** The tick arithmetic, phase ordering and observation of the clock are
correct and live: 4 phases/day × 365 days = 1460 ticks, `advancePhase` increments exactly one
tick per committed phase, and `runTick` advances the clock once before running the validated
canonical system set. The remaining gaps are a Night-phase recovery-hint dead end and two
low-severity evidence caveats (bankruptcy freezes the clock; the phase count is mirrored in two
modules).

## Technical vs economic result

- Technical: tick base, phase windows, canonical order, phase commit and multi-day sleep are
  wired end to end; observation exposes `yearIndex/day/phase/tick/date`.
- Economic: not assessed. This lens does not measure profitability; only whether the clock is
  live, observable and correct.

## Stage index

| Stage | Document | Result |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Functional |
| 2 Tick base | [stage-2-tick-base.md](stage-2-tick-base.md) | Functional |
| 3 Phase windows | [stage-3-phase-windows.md](stage-3-phase-windows.md) | Functional |
| 4 Canonical order | [stage-4-canonical-order.md](stage-4-canonical-order.md) | Functional |
| 5 Phase commit | [stage-5-phase-commit.md](stage-5-phase-commit.md) | Functional |
| 6 Multi-day sleep | [stage-6-multi-day-sleep.md](stage-6-multi-day-sleep.md) | Functional |
| 7 Comparability | [stage-7-comparability.md](stage-7-comparability.md) | Functional (source-verified) |
| 8 Evidence and settlement | [stage-8-evidence-and-settlement.md](stage-8-evidence-and-settlement.md) | Partial |

Findings: [findings-and-fixes.md](findings-and-fixes.md). Verification detail:
[verification.md](verification.md).

## Finding summary

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 0 |
| Medium | 1 |
| Low | 3 |

## Enhancement pass

Original verdict -> enhanced verdict: **Partially functional -> Partially functional**. All
three findings were re-derived from current source; no dispatcher probe is authorized, so
runtime remains **not re-probed**. Counts: **3 confirmed / 0 corrected / 0 invalidated / 1 new**
(NEW-01, Low: the attempt-horizon guard is bypassable with `wake_in_days`, and the sleep clamp
floors a clamped request at one day).

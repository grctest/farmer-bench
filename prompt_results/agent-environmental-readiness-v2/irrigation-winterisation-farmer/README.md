# Irrigation winterisation and frozen pipes - agent-readiness re-audit

Lens: irrigation winterisation and frozen pipes; closing the system before the day-280 deadline so
a cold snap cannot burst pipes. Persona: an AI agent running one fixed-seed 365-day season through
the public tool surface (no live model provider).

This is a re-audit after remediation. It is **static**: the prompt, the prior report, the lat.md
design docs and the current `src/` were read; no tests, check chains or 365-day simulations were run.
**No runtime probe was run.**

**Verdict: READY-WITH-GAPS.** The deadline, status, winterise action, deterministic Night burst,
65,000c repair and irrigation lock are live and wired. The remaining gaps are that
`servicePivot` still does not winterise (it now warns), the nominal winterisation lens does not
actually measure winterisation, an early hard freeze still cannot burst a pipe, and the winterise
action can charge the 6,000c close-out fee before the order is bindable.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status now publishes burst state and cost; the farm-wide alert/dueCount still count dryland fields. |
| 2 | Deadline | [02-deadline.md](02-deadline.md) | Day 280 is real and enforced at Night; no warning before it, and only an overdue system can burst. |
| 3 | Close-out action | [03-close-out-action.md](03-close-out-action.md) | Two real winterise verbs and a persisted stamp; the fee can post before binding fails, and `servicePivot` still does not stamp. |
| 4 | Cold snap | [04-cold-snap.md](04-cold-snap.md) | Deterministic Night burst on `frost OR tMinC < 0` - but only after the deadline. |
| 5 | Repair cost | [05-repair-cost.md](05-repair-cost.md) | 65,000c posts once at Night through a once-keyed `repairs`/`cash` entry; flat cost with no persisted origin marker. |
| 6 | Recovery | [06-recovery.md](06-recovery.md) | Repair clears the stamp and the 21-day lock expires; spill containment remains unreachable. |
| 7 | Profit | [07-profit.md](07-profit.md) | Asymmetry is priced, but no lens measures winterise-vs-neglect and the reference year is unprofitable. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked list.

## Re-audit summary

- **Prior findings:** 5 total - **0 fully resolved**, **3 partially resolved** (F1, F2, F4),
  **2 still present** (F3, F5).
- **New findings:** 9 (W1-W9) - 1 High, 2 Medium, 6 Low.
- **Open findings overall:** 14 (1 High, 5 Medium, 8 Low).
- **No Critical finding:** the intended loop (winterise -> stand-down; skip -> burst -> repair)
  is reachable and settles.
- Prompt-note claims checked in current `src/`: `burstUntilDay` is now a typed `FieldState` field
  (`src/farmbench/engine/state/field-state.ts:267`) - confirmed. `fieldInfrastructureServiceFactor`,
  `dailyWeather` and `weatherYearFor` all exist. The "no paired priced lens" caveat is out of date
  in one direction: a lens with this id now exists, but it is a soil-fertility patch, not a
  winterisation comparison (see F2). "Stale profitability prose" does not map to a prior numbered
  finding in this lens.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact
(for example `docs/reference/scripted-year-baseline.json`); **runtime-probed** = executed here
(none - this re-audit is static); **historical** = CHANGELOG/lat.md past change.

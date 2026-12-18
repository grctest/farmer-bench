# Equipment winter lay-up — agent-readiness audit (re-audit)

Prompt 46, the equipment winter-lay-up farmer. Lens: winter lay-up of idle equipment —
fogging, fuelling and storing machines before the frozen months so they survive until spring.
Persona: an AI agent running one fixed-seed 365-day season through the public tool surface
(no live model provider). Scope is the lay-up loop only; crops, livestock, marketing, home
life and succession are out of scope except where a lay-up decision changes them.

**Verdict: NOT READY.** The storage mechanic settles for real (8,500-cent posting, shed cover,
cold-soak protection), but agent control is broken: the Night pass is hard-coded to store the
whole fleet from the first Night of the run, `layUpRequested` is never set by any code path, and
the advertised reversal tool is the paid one while a free duplicate exists.

This re-audit is **static**: design docs (`lat.md`), `README.md` and `src/` were read and
searched with grep. **No runtime probe was run** (no tests, no full check chain, no 365-day
simulation).

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status shows `laidUp` and the lay-up year, but not the protection horizon, exposure count, shed slots or eligibility. |
| 2 | Deadline | [02-deadline.md](02-deadline.md) | No pre-freeze deadline signal; the calendar freeze band is Jan 24–Apr 14, so day 1 reads "freeze now". |
| 3 | Lay-up action | [03-lay-up-action.md](03-lay-up-action.md) | The tool lays up for a real 8,500 cents, but the Night pass is automatic and `layUpRequested` is dead. |
| 4 | Enforcement | [04-enforcement.md](04-enforcement.md) | Cover from a standing shed is real; `laidUp` persists past protection and is read by three different predicates. |
| 5 | Cold exposure | [05-cold-exposure.md](05-cold-exposure.md) | Exposure is real and weather-scaled, but capped at six nights per machine-year. |
| 6 | Cost and NAV | [06-cost-and-nav.md](06-cost-and-nav.md) | The fee is a balanced expense and avoided loss reaches resale NAV; the fee is flat and uncalibrated. |
| 7 | Profit | [07-profit.md](07-profit.md) | No lens prices the 8,500-cent fee against avoided cold loss; the named lay-up lens is a condition proxy. |

See [findings-and-fixes.md](findings-and-fixes.md) for the severity-ranked findings and exact
fixes, including the disposition of the previous F1–F6.

## Prompt inventory check (post-remediation notes)

- `COLD_WEAR_MULTIPLIER` — **confirmed**: `src/farmbench/engine/machinery.ts:167`, settled at
  `machinery-system.ts:438-440`.
- `sellAutomationAsset` — **confirmed**: `automation-assets.ts:552`; outside this lens (backup
  power, not machinery storage).
- `workWindowGateForOrder` — **confirmed**: `work-windows.ts:340`; outside this lens.
- Lay-up tool registration, the 8,500-cent balanced posting and shed cover protection are
  **all live** (see the stage docs).
- "None of the five findings was resolved" is **stale** (and the previous report lists six,
  F1–F6): F2 and F4 are partially addressed in current code (a named lay-up lens and an
  advisory avoided-loss comparator exist), though the substance of both gaps remains.
- `applyMachineLayUp` is still private (`machinery-system.ts:2442`) and the six-night cap
  remains (`machinery.ts:1609`) — **confirmed**.

## Evidence labels

**source-verified** = read in this checkout; **committed-artifact** = committed doc/artifact;
**runtime-probed** = executed here (**none**; the audit was static by operator compute limit);
**historical** = CHANGELOG/lat.md past change.

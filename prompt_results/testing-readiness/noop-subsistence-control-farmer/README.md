# No-op / subsistence control farmer - testing-readiness record

Prompt: `prompts/testing_prompts/10-noop-subsistence-control-farmer.md`.

## Scenario

- Fixed seed `1`; the agent performs no farming actions - only phase/day
  advance, reflection and sleep.
- Two forms: `farmbench run --seed 1` (default `noop_loop` driver) and a manual
  public-tool no-op session.
- Evidence labels: **runtime-probed** (smoke, a 2-day dispatcher session, a
  2-day sleep, this session on Bun 1.4.5), **source-verified** (`file:symbol`),
  **committed-artifact** (`tests/golden/canary-hashes.ts`),
  **historical** (prior report as a lead only).
- A full 365-day no-op run was attempted but did not complete within this
  environment's time/resource budget (it was still running after ~23 CPU
  minutes, and the environment later crashed). It is **not** re-probed here;
  see verification.md.

## Documents

| Document | Covers |
|---|---|
| [phase-clock-and-night.md](phase-clock-and-night.md) | phase clock, tick order, Night settlement, upkeep debt, reflection/sleep |
| [score-floor-and-bankruptcy.md](score-floor-and-bankruptcy.md) | bankruptcy, dual-basis score, band, persistence, idle observation |
| [findings-and-fixes.md](findings-and-fixes.md) | ranked findings with exact file/symbol fixes |
| [verification.md](verification.md) | probes run, evidence, what was not run |

## Overall verdict

**Guarded as a control, with a provisional band.** The no-op path advances
through the same `runTick` choke point as any run: sixteen canonical systems in
fixed order, exact system-set assertion, cheap summary invariants every tick and
the full invariant hub on Night close. After Night a reflection window opens
automatically and `end_phase` is refused until `end_day` closes it - the driver
encodes exactly that. Night obligations settle even with no actions: over two
days on seed 1 cash fell from 10,000,000c to 9,857,814c and NAV profit was
-103,254c on the holding basis. Bankruptcy was still null, and the score kept
the dual basis.

The score "floor" is not strict: the published no-op band is 0.5-1.5x opening
NAV (`provisional-interim`), so a do-nothing year is allowed to end positive.
The CLI no-op result also publishes only holding NAV, not the dual-basis score
or bankruptcy reason, and the no-op CLI path does not persist a run store or
archive.

## Technical vs economic result

- Technical: phase ticking, system order, Night settlement and invariants are
  shared with active runs and held on every probed tick; reflection and sleep
  behave as coded.
- Economic: the control is loss-making in the short probe (Night obligations
  exceed any no-action income), but the band does not assert that for a full
  year. The no-op is a determinism/floor reference, not a profitability claim.

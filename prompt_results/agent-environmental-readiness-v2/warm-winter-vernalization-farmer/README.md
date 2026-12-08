# Warm-winter vernalization audit

Prompt: `prompts/environmental-prompts/60-warm-winter-vernalization-failure-farmer.md`.
Lens: a warm winter fails the chilling requirement so a winter crop never joints and heads, independent of calendar GDD.

## Overall verdict

**Partially functional.** (original verdict -> enhanced verdict: Partially functional -> Partially functional)

Chilling hours are persisted on the stand, credited at Night, exposed in field status, scaled into GDD and used to clamp the stage to `vegetative` until satisfied. The gate is not merely advisory: `stageForStandGdd` blocks `flowering`/`grain_fill`/`mature`, `effectiveGddForDay` scales thermal time by the chilling fraction, and harvest of grain requires `mature`, so a stalled stand cannot be harvested and must be terminated/replanted. However, the core premise is weak: warm hours still earn 15% credit, so a fully warm winter reaches the 600-hour requirement in about 167 nights. A warm winter therefore rarely fails, and when it does the stand is not marked failed, it just stalls.

## Technical vs economic result

- **Technical:** exposed, reachable, executes, persists and is observable; crop-specific requirement is not honoured; zoned stands bypass the gate entirely (NEW-01).
- **Economic:** a failed winter produces no cash by itself; the agent must pay to terminate and replant (or switch to a spring crop). The late-planting haircut is calendar-only and does not respond to a warm winter.

## Enhancement pass

Re-verified against current source (no runtime probe). 7 original findings -> 5 confirmed, 2 corrected (severity only), 0 invalidated, 2 new (NEW-01 High zoned bypass, NEW-02 Low readout scope). The whole-field gate is real; the zoned path is the weak seam. See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Document index

- [stage-1-orientation.md](stage-1-orientation.md)
- [stage-2-chilling-accrual.md](stage-2-chilling-accrual.md)
- [stage-3-development-gate.md](stage-3-development-gate.md)
- [stage-4-provisional-haircut.md](stage-4-provisional-haircut.md)
- [stage-5-recovery.md](stage-5-recovery.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days, farm restricted to a chilling-dependent winter crop. Runtime **not re-probed**; claims are source-verified (file:line) or arithmetic on source constants.

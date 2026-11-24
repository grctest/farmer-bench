# Farm-security farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of scenario 79 (`prompts/79-farm-security-farmer.md`): can an AI agent run a loss-prevention strategy — install controls, patrol, raise/investigate alarms and collapse theft losses — end-to-end over a 365-day season through the public tool surface?

## Scope

- In scope: orientation (`get_security_status`), installation, patrols, alarms, deterrence math, Night theft settlement, profit (prompt §3); the named §4 symbols (`farm-security.ts`, `transfers-night.ts#theftNight`, `automation-assets.ts#installedSecurityCameras`, `observe.ts#buildObservation`).
- Out of scope: production depth, insurance claims and community relations except where a security decision changes them.

## Method

1. Read `prompts/79-farm-security-farmer.md` in full; read `agent-readiness-v3/farm-security-farmer/` README + findings + all seven stage docs (note: v3 uses `01-…` filenames, preserved here). v1/v2 have no scenario folder. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation); the "security deterrence" remediation claim was re-verified, not copied.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree.
3. Light fixed-seed probe (`createRun({seed:'1'})` → `createSession` → `invokeTool`) confirmed: two same-site/same-day alarms get distinct ids (`ALARM-0-1-…` / `…-2`), and `get_security_status.data` keys are `controls/alarms/openAlarms/theftDeterrenceFactor`. Other findings are **source-verified, runtime not re-probed**; no probe result is fabricated.

## Fresh bottom line

The security seam is **materially repaired since v3**. Confirmed **FIXED**: FS-01 (alarm ids are now run-unique via `uniqueNoticeId`, probe-confirmed), FS-02 (theft now fires on a deterministic per-year seeded night, so seed 1 sees a theft event), FS-03 (the undeterred `$400` event-poster was removed; `theftNight` is the sole deterrence-scaled posting owner). **PARTIAL**: FS-04 (sites are now validated via `isValidSecuritySite`, but deterrence remains whole-farm with no per-site exposure model).

Genuinely **still-open**: FS-05 (status exposes no coverage/power/cost/persistence, no catalog tool — probe-confirmed), FS-06 (worn camera deterrence expires silently), FS-07 (spend still dwarfs the maximum avoidable loss on the calibrated low-severity theft), FS-08 (no neighbour/reactive-alarm effects). No REGRESSED defects. Verdict: the mechanics are live and safe; the strategy is still economically cosmetic because one low-severity theft night cannot repay a hardened-farm budget.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| FS-01 | Critical | FIXED | Alarm ids run-unique via `uniqueNoticeId`; same-site/same-day raises no longer crash the tick. |
| FS-02 | High | FIXED | Deterministic per-year seeded theft night; seed 1 now rolls a theft event. |
| FS-03 | High | FIXED | Undeterred `events.ts` theft posting removed; `theftNight` sole deterrence-scaled owner. |
| FS-04 | Medium | PARTIAL | `siteId` validated against real sites; deterrence still farm-wide, no site-targeted protection. |
| FS-05 | Medium | still-open | Status omits coverage/power/cost/persistence; no security-catalog tool. |
| FS-06 | Medium | still-open | Worn cameras silently void deterrence as condition decays; no wear alert. |
| FS-07 | Medium | still-open | Security spend exceeds the avoidable loss on a low-severity theft night. |
| FS-08 | Low | still-open | No neighbour-standing effect or reactive theft-triggered alarm. |

## Document map

| Document | Stage |
|---|---|
| [01-orientation.md](01-orientation.md) | Status read, coverage, power, deterrence |
| [02-installation.md](02-installation.md) | Buying lights/alarms/locks/GPS at validated sites |
| [03-patrols.md](03-patrols.md) | Paid patrols and the seven-day deterrence clock |
| [04-alarms.md](04-alarms.md) | Raising and investigating alarms; run-unique ids |
| [05-deterrence-math.md](05-deterrence-math.md) | Multiplicative factors, cameras, power gating, farm-wide scope |
| [06-losses.md](06-losses.md) | Night theft severity, single deterrence-scaled posting |
| [07-profit.md](07-profit.md) | Spend vs avoidable loss, seed-1 outcome |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — crashes a run or blocks the strategy.
- **High** — strategy cannot achieve its outcome, or most of the effect bypasses it.
- **Medium** — works mechanically but is unobservable, uncalibrated or uneconomical.
- **Low** — cosmetic/downstream gap with no direct loss-path effect.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.

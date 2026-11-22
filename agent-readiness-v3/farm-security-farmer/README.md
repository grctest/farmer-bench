# Farm-Security Farmer — V3 Scenario-Readiness Audit

## Scope and method

This is a fresh, re-derived audit of the narrow loss-prevention strategy: buy lights, alarms, locks and GPS trackers, patrol to refresh the deterrence clock, and raise/investigate alarms so theft losses collapse. It traces only the seven stages in section 3 of `prompts/79-farm-security-farmer.md`; production depth, insurance claims, home life and succession are out of scope.

Method: read the non-test `lat.md/*.md` docs and root `README.md` (focus: `lat.md/land-water.md#Farm security`, `lat.md/finance-night.md#Night finance internals#Transfers and compliance`, `lat.md/community-welfare.md#Community and welfare#Community standing`, `lat.md/tool-domains.md#Tool domains#Schema fallbacks`, `lat.md/tool-catalog.md#Tool catalog#Crop and animal expansion`); adopt the persona; drive fixed seed `1` through the public dispatcher (`createRun` -> `createSession` -> `invokeTool`, no live provider); trace all seven stages for exposure, reachability and real settlement; verify against the named current source files.

This is a NEW prompt (79): no v1/v2 `farm-security-farmer` folder exists, and no v1/v2 finding covers the security seam. Every finding below is therefore `NEW`; there are no post-v2 `FIXED` items to report for this scenario. The v2/final remediation passes closed many money/crash defects elsewhere but did not touch `src/farmbench/engine/farm-security.ts` or the night theft path.

## Fresh bottom line

**Works now:** All five security tools are registered and reachable through the public dispatcher (`install_security_control`, `run_security_patrol`, `raise_security_alarm`, `investigate_security_alarm`, `get_security_status`; 401 tools in `listTools()`), their arguments are expressible in the fallback schemas, and controls/patrols/investigations post real ledger entries (debit `repairs`, credit `cash`). Deterrence math is live and correct: four controls produced factor `0.395` (`0.8*0.72*0.88*0.78`), a patrol took it to `0.356`, a security camera took it to `0.25`, a grid outage removed powered/camera deterrence, `theftNight` with a forced theft event posted exactly `2500*0.88 = 2200` cents, and the 7-day patrol clock visibly expired (day 1 `0.792` -> day 9 `0.88`).

**Breaks now:** Raising two alarms at the same site on the same day creates duplicate alarm ids and crashes the next phase tick with `TypeError: security control is invalid` from `assertSecurityState` (verified). A full seed-1 season produced **zero theft events and zero theft postings** over 1460 ticks, so there is no loss for the persona to deter in the audited seed. If theft does fire, `src/farmbench/engine/events.ts#createEventSystem:130-147` posts an undeterred `$400` loss while `src/farmbench/engine/finance/transfers-night.ts#theftNight:111-120` posts a deterrence-scaled `$25` loss, so at most about 6% of the realized theft loss responds to security. `siteId` is an unvalidated free-form label with no effect on deterrence, `get_security_status` exposes no coverage/power/cost/persistence, camera wear silently voids deterrence, and the spend cannot be repaid by the avoidable loss. **The security mechanics are real, but for this seed and calibration deterrence is economically cosmetic.**

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| FS-01 | Critical | NEW | Duplicate alarm ids from same-site/same-day raises crash the next phase tick via `assertSecurityState`. |
| FS-02 | High | NEW | Seed 1 rolls zero theft events in a full 365-day year; no theft posting exists to deter. |
| FS-03 | High | NEW | Theft is posted twice: undeterred `$400` in `events.ts` plus deterrence-scaled `$25` in `theftNight`; deterrence touches only ~6% of loss. |
| FS-04 | Medium | NEW | `siteId` is an unvalidated label and deterrence is farm-wide; site-targeted protection is impossible. |
| FS-05 | Medium | NEW | `get_security_status` omits coverage, power needs, costs and persistence; no security-catalog tool exists. |
| FS-06 | Medium | NEW | Camera deterrence silently expires as condition decays one point per night; no wear alert. |
| FS-07 | Medium | NEW | Security spend ($6,050 controls + $4,000 camera + $4,380/yr patrols) dwarfs the maximum avoidable loss. |
| FS-08 | Low | NEW | Alarms/patrols have no neighbour-standing or other downstream effect; self-raised investigations are pure cost. |

## Document map

- [Stage 1 — Orientation](01-orientation.md)
- [Stage 2 — Installation](02-installation.md)
- [Stage 3 — Patrols](03-patrols.md)
- [Stage 4 — Alarms](04-alarms.md)
- [Stage 5 — Deterrence math](05-deterrence-math.md)
- [Stage 6 — Losses](06-losses.md)
- [Stage 7 — Profit](07-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Severity legend

- **Critical** — crashes a run or blocks the entire strategy.
- **High** — strategy cannot achieve its stated outcome or most of the effect bypasses it.
- **Medium** — works mechanically but is unobservable, uncalibrated, or uneconomical.
- **Low** — cosmetic/downstream gap with no direct loss-path effect.
- **Status** — `FIXED` (verified closed in current code), `still-open` (known unresolved), `NEW` (found by this audit).

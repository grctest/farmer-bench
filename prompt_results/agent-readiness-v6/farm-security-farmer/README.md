# Prompt: The farm-security farmer

Audit of `prompts/scenario-prompts/79-farm-security-farmer.md` — the loss-prevention persona, re-derived from the current tree on 2026-12-29 and **remediated on 2026-12-31**.

## Verdict

**Fully functional (technical support)** — all seven audit findings are implemented and verified in the current tree. Separate **economic result: not viable within 365 days at the current published prices** (a recorded calibration gap, not a missing mechanic).

- **Technical support: fully functional.** The control → deterrence → `theftNight` → alarm-response loop is wired end to end: five public tools, real cash/ledger postings, site-scoped controls/patrols/alarms, a persisted deterrence factor consumed by `theftNight`, engine-raised theft alarms that paid investigation clears, condition wear, expired-record pruning, and a status read that accepts `siteId`/`site_id` and publishes payback economics. All findings FS-1, FS-2, FS-4, FS-5, FS-6, FS-7 and FS-8 were fixed at the root cause and covered by regression tests.
- **Economic result: calibration gap.** Theft loss is now priced from the published realism exposure (`event_theft_exposure_cents` = 80,000c; 40,000c at the low-severity band midpoint) via `eventLossCents` with magnitude and compound factor, instead of the old hardcoded 2,500c. At the current control prices the payback remains multi-year (lone lock ≈9.4 yrs, lighting ≈22.5 yrs, alarm ≈23.2 yrs, four-control stack ≈25.0 yrs), and the public status now publishes `expectedLossAvoidedCentsPerYear`, `installedControlCostCents`, and `paybackYears` so the gap is visible. Closing it is an exposure/price calibration decision, not a missing mechanic. See `findings-and-fixes.md#Implementation status` and `07-profit-repeatability.md`.

Every pre-remediation claim below is preserved as historical audit evidence; every finding's current disposition is in the Implementation status section of `findings-and-fixes.md`.

## Scope and fixed context

- Ruleset: `realism_v1` (single ruleset, `resolveRunConfig`).
- Opening scenario: `standard` (`CANONICAL_OPENING_ID`), standard difficulty, starting capital 10,000,000c.
- Horizon: 365-day season (four-phase clock: M/A/E/N).
- Seed: none executed — no dispatcher probe was run. Probes were not authorized for this pass.
- Paths not modified: `src/`, `tests/`, catalogs, config, `lat.md/`.

## Evidence classes used

| Class | Meaning | Used here |
|---|---|---|
| `source-verified` | Read directly from current `src/` / `lat.md/` | All findings and traces |
| `committed-artifact` | Dated artifact in repo | None relied upon |
| `runtime-probed` | Fixed-seed dispatcher execution | None (not authorized) |
| `historical` | Prior audit note, lead only | Only to confirm prior fix/status |

## Report contents

- [verification.md](verification.md) — symbol/schema/doc resolution table and method
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and regression scenarios
- [01-orientation.md](01-orientation.md)
- [02-installation.md](02-installation.md)
- [03-patrols.md](03-patrols.md)
- [04-alarms.md](04-alarms.md)
- [05-deterrence-math.md](05-deterrence-math.md)
- [06-losses.md](06-losses.md)
- [07-profit-repeatability.md](07-profit-repeatability.md)

## Findings at a glance (current, post-remediation)

| ID | Severity | Summary | Status |
|---|---|---|---|
| FS-1 | High | Alarm investigation now lowers deterrence factor/theft loss; theft raises an engine alarm | Implemented and verified |
| FS-2 | High | Theft loss re-sourced to the published 80,000c exposure × magnitude/compound; payback economics published | Implemented and verified (calibration gap recorded) |
| FS-4 | Medium | Theft event carries a deterministic site; controls/patrols/alarms are site-scoped | Implemented and verified |
| FS-5 | Medium | `get_security_status` declares `siteId`/`site_id` and narrows the view | Implemented and verified |
| FS-6 | Low | Security control condition wears 100/365 per Night via the finance Night composer | Implemented and verified |
| FS-7 | Low | Expired controls are pruned (install and Night) so the 12-record cap frees | Implemented and verified |
| FS-8 | Low | Published theft exposure and `compoundFactor` now drive `theftNight` | Implemented and verified |
| F4 (prior) | — | Alarm cap now frees investigated records (`raiseSecurityAlarm` prunes + `nextSequenceAfter`) | Resolved, verified |
| F3 (prior) | — | Uncovered theft remainder posts to `accounts_payable`, counted in NAV obligations | Not reproduced (verified) |

## Pre-remediation snapshot (2026-12-29 audit)

The tables below preserve the original audit findings verbatim; their "Open" statuses describe the pre-remediation tree.

| ID | Severity | Summary | Status |
|---|---|---|---|
| FS-1 | High | Alarm investigation has no effect on deterrence or theft loss; alarms have no seeded source | Open |
| FS-2 | High | Security tech tree cannot pay back within 365 days at current theft magnitudes | Open |
| FS-4 | Medium | Theft path is farm-wide: `theftNight` calls `theftDeterrenceFactor(next)` without `siteId`; controls sum across all sites | Open |
| FS-5 | Medium | `get_security_status` provider schema omits `siteId`/`site_id`; boundary rejects it although the handler supports it | Open |
| FS-6 | Low | Security control `conditionPct` never degrades (no wear caller) | Open |
| FS-7 | Low | Expired controls remain in `controls` and consume the 12-record cap | Open |
| FS-8 | Low | Published theft exposure (`event_theft_exposure_cents`, 80,000c) and `compoundFactor` are unused by `theftNight` | Open |
| F4 (prior) | — | Alarm cap now frees investigated records (`raiseSecurityAlarm` prunes + `nextSequenceAfter`) | Resolved, verified |
| F3 (prior) | — | Uncovered theft remainder posts to `accounts_payable`, counted in NAV obligations | Not reproduced (verified) |

Post-remediation context: `src/`, `tests/`, and `lat.md/` were updated for FS-1/FS-2/FS-4/FS-5/FS-6/FS-7/FS-8; a fixed-seed single-seed probe (`/tmp/probe-security.ts`) and targeted unit tests were executed (see `verification.md`).

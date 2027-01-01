# 07 — Profit and repeatability

Goal: decide whether the security tech tree can pay back over a 365-day season, and whether repeated patrol/alarm cycles are viable.

**Post-remediation status (2026-12-31): Mechanically repeatable and live; economic payback remains a calibration gap.** All deterrence mechanics are wired and observable (including `paybackYears`), but at 80,000c published exposure and current control prices the payback is multi-year (lone lock ≈9.4 yrs, full four-control stack ≈25.0 yrs).

**Original stage verdict (pre-remediation, 2026-12-29): Economically not viable (source-verified arithmetic). Repeatable mechanically.**

## Fixed context for the arithmetic

- Ruleset `realism_v1`; opening `standard`; horizon 365 days; standard starting capital 10,000,000c.
- Theft event: exactly one per season, `severity: 'low'` → base loss **2,500c** (`transfers-night.ts:219`).
- Best-case deterrence floor: `0.05` → minimum realized loss 125c → **maximum loss avoided per season = 2,375c ($23.75)**.
- No fixed-seed dispatcher run was executed; the protected-vs-unprotected season comparison below is source-derived arithmetic, not `runtime-probed`.

## Cost of the tech tree

| Item | Cost (cents) | Coverage | Factor with item alone | Loss avoided / yr | Payback (yrs) |
|---|---:|---:|---:|---:|---:|
| Lock | 45,000 | 0.12 | 0.88 | 300 | 150 |
| GPS tracker | 120,000 | 0.22 | 0.78 | 550 | 218 |
| Lighting (powered) | 180,000 | 0.20 | 0.80 | 500 | 360 |
| Alarm (powered) | 260,000 | 0.28 | 0.72 | 700 | 371 |
| All four, one site | 605,000 | — | 0.395 | 1,512 | ~400 |
| Security camera | 400,000 (+30,000/yr maintenance) | cameraShare 0.25 | 0.25 | 1,875 | ~213 (ignoring maintenance) |
| Patrol (per call) | 1,200 | patrolShare 0.90 | — | 250 per covered theft | net −950/call |
| Investigation (per call) | 800 | 0 | — | 0 | never |

- Even the cheapest item (lock, 45,000c) costs **18.9×** the maximum possible annual avoided loss (2,375c).
- The full advertised stack (controls 605,000c + camera 400,000c + 30,000c/yr maintenance) costs ≥1,005,000c in year 1 to avoid at most 2,375c.
- Patrols are net-negative even if perfectly timed: 1,200c to save at most 250c.

## Repeatability

- Control installs, patrol refreshes, alarm raise/investigate, and the theft settlement are all idempotent/bounded and repeatable without state corruption (see stages 02–06).
- Two implemented defects cap long-run use: expired controls still consume the 12-record cap (FS-7) and control condition never degrades (FS-6); neither helps payback.
- Because the deterrence path itself is live and `theftNight` consumes it, a *fixed-seed protected vs unprotected* run would show a smaller loss. The **absolute** difference is bounded by 2,375c/yr, so no protected season can recoup the controls.

## Evidence matrix

| Gate | Result | Detail |
|---|---|---|
| Exposed | pass | 5 tools registered, not placeholders |
| Reachable | pass | phase/state prerequisites satisfied; start capital covers costs |
| Executed | pass | handlers mutate persisted state and post ledger entries |
| Effective | partial | deterrence works; alarm investigation has no loss effect (FS-1); site scope ignored (FS-4) |
| Observable/recoverable | partial | alerts/status present; per-site status unreachable (FS-5) |
| Settled/durable | pass | single cash/ledger postings; NAV and obligations correct |
| Repeatable/economical | **fail** | second-cycle and season economics strongly negative (FS-2) |

## Conclusion

Technical support is partial; **economic viability fails decisively** at current theft magnitudes and control costs. Recommended direction (see `findings-and-fixes.md`): either scale the theft loss to the published exposure (e.g. `event_theft_exposure_cents` = 80,000c with its magnitude band) or reprice controls by ~2 orders of magnitude, and make alarm response reduce losses.

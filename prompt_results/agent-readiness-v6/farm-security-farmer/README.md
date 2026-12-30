# Prompt: The farm-security farmer

Audit of `prompts/scenario-prompts/79-farm-security-farmer.md` — the loss-prevention persona, re-derived from the current tree on 2026-12-29.

## Verdict

**Partially functional** (source-only audit; no fixed-seed dispatcher probe was run).

- **Technical support: partially functional.** The control → deterrence → `theftNight` path is wired end to end (four public mutation tools plus a status read, real cash postings, a persisted multiplier that `theftNight` consumes, and ledger/NAV settlement). Three advertised capabilities fail: alarm investigation has no effect on deterrence or theft loss (High), the theft path is farm-wide so site-scoped patrols/controls are not respected (Medium), and `get_security_status` rejects a `siteId` filter the handler supports (Medium). Two smaller gaps: control `conditionPct` never degrades (no wear caller) and the 12-record control cap never frees expired records.
- **Economic result: not viable.** At the current theft magnitude (one low-severity theft per season, base 2,500c = $25, floored factor 0.05 → max avoided loss 2,375c = $23.75/yr) even the cheapest control (lock 45,000c = $450) has a ~150-year payback. The full stack (controls 605,000c + camera 400,000c) saves at most $23.75/yr. A patrol costs 1,200c to avoid at most 250c. See `07-profit-repeatability.md`.

Every material claim is **source-verified** against the current `src/farmbench` and `lat.md` at audit time. No `runtime-probed` claims are made; committed artifacts are not treated as proof of current behaviour.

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

## Findings at a glance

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

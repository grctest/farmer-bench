# Verification

Re-verification on 2026-12-29 against the current `src/` and `lat.md/` tree. No fixed-seed dispatcher probe was executed (operator authorization was not supplied), so no `runtime-probed` claim is made.

## Fixed audit scenario

| Field | Value |
|---|---|
| Seed | `security-audit` |
| Ruleset | `standard` difficulty; `shockFrequencyMultiplier = 1` |
| Opening scenario | `src/farmbench/engine/scenario.ts#buildStartingState` (year 0, day 1, 10,000,000c cash) |
| Horizon | 365 days / 1,460 ticks, 4 phases per day |
| Events catalog theft row | `annual_probability: 0.05`, `severity: "low"` |
| Year-0 theft day for this seed | `218` (`1 + floor(uniform('security-audit','events',0,'theft-day',0) * 365)`) |

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` (ts) |
|---|---|---|---|---|
| `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS` | yes | yes | yes | 8 |
| `src/farmbench/engine/farm-security.ts#installSecurityControl` | yes | yes | yes | 3 |
| `src/farmbench/engine/farm-security.ts#theftDeterrenceFactor` | yes | yes | yes | 26 |
| `src/farmbench/engine/farm-security.ts#theftDeterrenceBreakdown` | yes | yes | yes | 3 |
| `src/farmbench/engine/farm-security.ts#runSecurityPatrol` | yes | yes | yes | 3 |
| `src/farmbench/engine/farm-security.ts#raiseSecurityAlarm` | yes | yes | yes | 3 |
| `src/farmbench/engine/farm-security.ts#investigateSecurityAlarm` | yes | yes | yes | 3 |
| `src/farmbench/engine/farm-security.ts#securityStatusView` | yes | yes | yes | 10 |
| `src/farmbench/engine/farm-security.ts#securityAlerts` | yes | yes | yes | 4 |
| `src/farmbench/engine/farm-security.ts#MAX_SECURITY_CONTROLS` | yes | yes | yes | 4 |
| `src/farmbench/engine/farm-security.ts#MAX_SECURITY_ALARMS` | yes | yes | yes | 5 |
| `src/farmbench/engine/finance/transfers-night.ts#theftNight` | yes | yes | yes | 3 |
| `src/farmbench/engine/infrastructure-assets.ts#COLD_STORE_FLOOD_PROTECTION_FACTOR` | yes | yes | yes | 2 |
| `src/farmbench/engine/infrastructure-service.ts#fieldInfrastructureServiceFactor` | yes | yes | yes | 2 |
| `src/farmbench/engine/scoring.ts#computeNav` | yes | yes | yes | 43 |

All 15 anchors resolve; 0 zero-caller symbols.

## Tool-surface checks (projected from `exportToolSchemas()`)

| Tool | Phase | Domain | Closed schema | Required list | Notes |
|---|---|---|---|---|---|
| `install_security_control` | M/A/E | operations | yes | none | has `site_id`, `control_id`, no enum (`F-S6`) |
| `run_security_patrol` | M/A/E | operations | yes | none | has `site_id` |
| `raise_security_alarm` | M/A/E | operations | yes | none | has `site_id` |
| `investigate_security_alarm` | M/A/E | operations | yes | none | has `alarm_id` |
| `get_security_status` | `*` | operations | yes | none | **no `site_id`** despite handler support (`F-S6`) |

## Cross-checks performed

- `theftNight` is invoked from `src/farmbench/engine/finance-system.ts#createFinanceSystem` only on the night phase; the events system is registered before finance in `src/farmbench/engine/systems.ts#createStandardSystems`, so a theft event created on the night tick is settled on the same tick.
- `theftDeterrenceBreakdown` is the single arithmetic source for `theftDeterrenceFactor` (status and loss path agree by construction).
- `postUncoveredObligation` writes `accounts_payable`; `computeNav` includes accounts payable in liabilities (source-verified, not economically evidenced in a full-year run).
- `assertSecurityState` validates the control/alarm record bounds and ids.
- Seed value check: `uniform('security-audit','events',0,'theft-day',0)` → theft day 218 (computed with the repo's `core/rng.ts#uniform`).

## Economic arithmetic (source-verified, not runtime)

- Theft base (low) = 2,500c; medium = 10,000c; high = 25,000c.
- Cheapest control `lock` = 45,000c for 0.12 coverage → max 300c/yr saving.
- Full one-site basket (lighting + alarm + lock + GPS) = 605,000c → controlShare `0.3956` → loss 2,500 × 0.396 ≈ 989c (max 1,511c saving).
- Patrol = 1,200c for 0.9× for 7 days; expected saving if the theft day is uniformly unknown ≈ `(7/365) × 250c ≈ 4.8c` per patrol.
- With the current `events.ts` trigger, the theft occurs every year, so the "annual expected loss" is 2,500c (not 0.05 × 2,500c = 125c). Even at 2,500c/yr, no control pays back within 365 days → `F-S2`.

## What remains unverified

- Runtime execution of the five dispatcher tools (state mutation, rejection codes, ledger postings) and the end-of-year NAV effect were not probed in this pass. The report's claims about behaviour are `source-verified` only.
- No fixed-seed 365-day run was produced to evidence the economic margin (`F-S2`) or the NAV treatment of `accounts_payable`; those rest on source arithmetic and `computeNav` reads.

## Summary

- Anchors checked: 15; missing: 0; unexported: 0; zero-caller: 0.
- lat.md references read: `README.md`, `CHANGELOG.md`, `lat.md/land-water.md#Farm security`, `lat.md/enterprise-economics.md#Ancillary income`, `lat.md/finance-night.md`, `lat.md/invariants.md`, `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`.
- Files modified: only the seven Markdown files in this report directory.

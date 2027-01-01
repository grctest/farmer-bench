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

---

## Implementation verification (2027-01-01)

All findings above were implemented in source on 2027-01-01 and verified with the narrowest relevant checks.

### Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/engine/farm-security.test.ts` | **pass** — 21 tests, 0 fail (includes six new `infra farm security controls readiness` regressions `F-S2`, `F-S3`, `F-S4`, `F-S5`, `F-S6`, `F-S9`) |
| `bun test tests/unit/engine/farm-security.test.ts tests/duplicate-installs.test.ts` | **pass** — 25 tests, 0 fail |
| `bun test tests/unit/entity-readiness/automation-security-camera.test.ts tests/unit/engine/enh-night-exactly-once.test.ts` | **pass** — 23 tests, 0 fail (camera theft-loss expectation updated to the new published exposure) |
| `bun test tests/unit/backlog-r17-agent1.test.ts` | **pass** — 2 tests, 0 fail |
| `bunx biome check src/farmbench/engine/farm-security.ts src/farmbench/tools/registry/farm-security.ts src/farmbench/engine/events.ts tests/unit/engine/farm-security.test.ts tests/unit/entity-readiness/automation-security-camera.test.ts` | **pass** — 5 files clean (one test-format fix applied with `--write`) |
| `bun run lat check` | **pre-existing failures only** — 297 repo-wide errors reported, none in the three `lat.md` files edited here (`land-water.md`, `finance-night.md`, `events-markets.md`); grep of the output for those files returned no rows |
| `bun run tools:parity` | **pass** — `Tool schema/registry parity passed (550 registered, 558 provider schemas)` |
| `bun run docs:tools` then `bun run docs:tools:check` | **pass** — regenerated the tool reference shards for the new `required`/enum schemas (`Tool reference docs match 550 schemas across 161 domain files`) |
| `bun run types` | **environment-limited** — terminated by the 240 s timeout before completing; repo-wide `tsc --noEmit` is too slow for this box |
| scoped `bunx tsc --ignoreConfig --noEmit --skipLibCheck ... src/farmbench/engine/farm-security.ts src/farmbench/tools/registry/farm-security.ts` | **environment-limited** — also timed out (`exit=124` after 280 s); the transitive import graph is large enough that no scoped `tsc` fits this box |
| fixed-seed dispatcher probe `/tmp/probe-farm-security.ts` | **pass**, evidence below |

### Fixed-seed dispatcher probe (`security-audit`)

```
before factor 1 expected 50000
install OK { id: "SEC-yard-lock", costCents: 4000 }
after {"factor":0.88,"avoided":6000,"cost":4000,"paybackYears":0.7,"expired":false,"nextEnablingTool":null}
duplicate DUPLICATE_CONTROL
missing controlId VALIDATION_ERROR
snake patrol OK
install_security_control required= ["siteId","controlId"] props= siteId,site_id,controlId,control_id,dry_run
run_security_patrol required= ["siteId"] props= siteId,site_id,dry_run
raise_security_alarm required= ["siteId"] props= siteId,site_id,dry_run
investigate_security_alarm required= ["alarmId"] props= alarmId,alarm_id,dry_run
get_security_status required= undefined props= siteId,site_id,dry_run
```

### Seeded draw evidence (`F-S3`)

- `uniform('sec-seed-6','events',0,'theft-occurrence',0) = 0.0475 < 0.05` → one theft event in year 0.
- `uniform('sec-seed-0','events',0,'theft-occurrence',0) = 0.4457 ≥ 0.05` → zero theft events in year 0.
- `uniform('security-audit', 'events', 0, 'theft-occurrence', 0) = 0.0129 < 0.05` → the audit seed still sees its year-0 theft.

### What remains unverified

- The full 365-day fixed-seed dispatcher run and the end-of-year NAV reconciliation of `accounts_payable` were not run (long-running sweep flagged out of scope for this pass). The economic margin is evidenced by the source arithmetic and the `get_security_status` probe above.
- Repo-wide `bun run types` did not finish inside 240 s on this machine and was recorded as environment-limited rather than muted.

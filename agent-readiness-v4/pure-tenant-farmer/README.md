# Pure tenant farmer — agentic readiness audit (v4)

A fresh, current-state audit of whether an agent owning **no land** can lease acreage, farm it, pay rent, respect notice/renewal dates, and clear a profit through the public tool surface over a 365-day season. v4 re-derives every v3 finding against the current tree; v1/v2/v3 were consulted and their proposed fixes re-verified against source, not copied.

## Scope

- In scope: zero-owned-acre opening, lease acquisition (fixed/flex/crop-share/pasture), leased parcels as farmable fields, water/drainage, rent visibility in the payable wall, settlement, notice/renewal/exit, acreage/programs, tenant NAV, profitability.
- Out of scope: land purchase/permanent improvements/multi-decade forestry, deep machinery empires, home life/succession (`prompts/20-pure-tenant-farmer.md` §5).

## Method

1. Read `prompts/20-pure-tenant-farmer.md`, the v3 folder fully, v1/v2 for reference, `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. Re-opened every cited `src/...` file and confirmed the current symbol/line; every citation below was checked against the current file.
3. **Runtime limit:** no new fixed-seed probe was run in this pass. Findings marked "source-verified, runtime not re-probed" rely on current source plus regenerated artifacts; no probe result is fabricated.

## Fresh bottom line

**Most v3 residuals closed; F13 remains open.** F13 is only **PARTIAL**: `docs/reference/scripted-year-baseline.json:16-44` is 2/3 profitable (seed 1 `profitable: false` at −478,835¢; seeds 2–3 +945,707/+1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) only sets the published-flag threshold; `:40-55` fails closed when a flag disagrees with recomputed profit, so an honestly flagged unprofitable seed 1 is allowed. F14 is FIXED (`lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks). All five v3 NEW findings are closed: NEW-1 — `upcomingObligationItems` now skips flex/crop-share leases (`src/farmbench/engine/finance/obligations-night.ts:181-200`), so no phantom base-rent payables; NEW-2 — `triggerCents`/`bonusSharePct` are now in the fallback schema and the handler; NEW-3 — `settle_crop_share` derives structure from the agreement and rejects fixed leases (`src/farmbench/tools/registry/leases.ts:716-725`); NEW-4 — `lease_pasture` materializes a pasture field (`leases.ts:560-638`); NEW-5 — the seeded lease now carries `parcelId: lease.id` (`src/farmbench/engine/scenario.ts:336`). F2/F3/F5 therefore close too.

**Still open:** F13 — seed 1 remains unprofitable (benchmark only 2/3 profitable) and no tenant-specific band exists; F8 — `missedNoticeRecurrenceDay(365)` still returns an out-of-range dead day (`src/farmbench/engine/leases.ts:51-57`) and `expireRentRenegotiations` is inert; F15 — a few dead/duplicated helpers remain. Caveat: the baseline is whole-farm scripted and the `tenant_farmer` driver is still a read-only probe. No NEW or REGRESSED defect was found.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F13 | Blocker | still-open (partial) | Benchmark only 2/3 profitable (seed 1 unprofitable); flags verified bidirectionally; no tenant band. |
| F14 | Medium | FIXED | Stale doc profitability contradiction corrected. |
| NEW-1 | Medium | FIXED | No phantom base-rent payables for flex/crop-share leases. |
| NEW-2 | Medium | FIXED | Trigger-flex args now in fallback schema and handler. |
| NEW-3 | Low | FIXED | `settle_crop_share` rejects fixed leases. |
| NEW-4 | Low | FIXED | AUM leases materialize a pasture field. |
| NEW-5 | Low | FIXED | Seeded lease has `parcelId`; renewal no longer skips it. |
| F2 | Blocker | FIXED | AUM rent persists and creates a grazing field. |
| F3 | Blocker | FIXED | Notice/exit tools work and seeded lease renews. |
| F5 | High | FIXED | 50/50 + cycle/trigger flex + calibrated default live. |
| F8 | High | still-open (partial) | `missedNoticeRecurrenceDay` dead/out-of-range; renegotiation expiry inert. |
| F15 | Low | still-open (partial) | A few dead/duplicated lease helpers and constants remain. |
| N1/F1/F4/F6/N2/F7/F9/F10/F11/F12 | Critical–Medium | FIXED | Zero-rent crash, land materialization, NAV rent, water date, deadlines, renegotiation, validation, owner activation, CRP/acreage. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Zero-owned-acre opening, NAV, payable wall, deadlines, status tool |
| [stage-2-lease-acquisition.md](stage-2-lease-acquisition.md) | Cold-start leasing, fixed/flex/50-50/pasture, calibrated rent, notice, auction |
| [stage-3-farming-leased-acres.md](stage-3-farming-leased-acres.md) | Leased parcels as fields, work orders, water/drainage |
| [stage-4-rent-and-settlement.md](stage-4-rent-and-settlement.md) | Installments, crop-share/flex/grazing settlement, payable wall |
| [stage-5-renewal-and-exit.md](stage-5-renewal-and-exit.md) | Notice, renewal, missed-notice, renegotiation, exit |
| [stage-6-compliance-and-acreage.md](stage-6-compliance-and-acreage.md) | Acreage reports, FSA/CRP on leased acres, schema fallbacks |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed lease-only result vs rent |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — a normal public-tool call crashes Night settlement.
- **Blocker** — makes a profitable lease-only year impossible.
- **High** — silently rolls a bad lease forward, double/mis-charges, flatters NAV or fails an invariant.
- **Medium** — unreachable calibration/observability or survivable value-destroying path.
- **Low** — dead helpers, duplicated constants, minor drift.
- Status: **FIXED** verified closed; **still-open** re-confirmed present; **NEW**/**REGRESSED** first raised or re-broken in v4 (none here).

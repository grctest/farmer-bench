# Certification premium - agent-sales-readiness audit (v2 re-run)

Lens: **active certification multiplies sale price while a failed audit must remove it**.
Persona: an AI agent playing one fixed-seed 365-day season through the public tool surface
(`--seed 1`), whose whole edge is certification-to-price transmission.
Scope: certification only. Nutrient math, livestock health, home life, succession and
ecosystem credits are out of scope except where a certified sale directly changes them.

## Verdict

**NOT READY.** The certification loop is wired end-to-end through public tools - an
application persists real state and pays a real fee, seven public sale tools call
`resolveCertificationSale`, a suspension does remove the premium and a caught audit posts a
real fine - but the premium is **not paid at its published rate**. `certificationPremiumPct`
prorates a percentage by `enrolled acres / sale units`, mixing acres with bushels, pounds,
kilograms or heads, so the 9% transitional headline is worth hundredths of a percent at
realistic volumes while splitting a lot into acre-sized chunks restores the full rate. The
audit draw is also scheduled before records can exist, and re-rolls on every sale day, so the
published 35% audit probability is not the probability the season actually faces.

No test suite was run (operator constraint). Evidence is source-verified file/symbol traces
plus one lightweight fixed-seed RNG probe reproducing the audit draw.

## Stage documents

| # | Stage | Document | Headline |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Status, records and headline premium are visible; the effective paid rate and channel gates are not. |
| 2 | Application | [02-application.md](02-application.md) | `apply_certification` mutates persisted state and posts a real fee; acreage is checked against total field acres only. |
| 3 | Transition definition | [03-transition-definition.md](03-transition-definition.md) | The one-season profile is honored through the catalog row, but two definitions and uneven appending remain. |
| 4 | Premium helper | [04-premium-helper.md](04-premium-helper.md) | `certificationPremiumPct` has one live engine caller (`resolveCertificationSale`) and six settlement outlets - the seam is live, the arithmetic is dimensionally wrong. |
| 5 | Sale resolution | [05-sale-resolution.md](05-sale-resolution.md) | The premium rides cash at every traced outlet and caller prices are rejected; outlet gating and provenance are incomplete. |
| 6 | Audit failure | [06-audit-failure.md](06-audit-failure.md) | A caught audit suspends and zeroes the premium, but the draw is a pre-records lottery (seed-1 probe: day-3 sale draw 0.0324 < 0.35 fires). |
| 7 | Channel access | [07-channel-access.md](07-channel-access.md) | Suspension closes `food_hub` (`local_csa`) and zeroes premiums everywhere; other channels never check `requires_certification`. |
| 8 | Settlement and evidence | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Value lands in cash when a premium is paid, but no committed artifact records a paid certification premium; the committed certified sale withholds it. |

See [findings-and-fixes.md](findings-and-fixes.md) for the ranked list with file/symbol fixes.

## Findings at a glance

| Severity | Count | Ids |
|---|---|---|
| High | 2 | F-01 premium proration; F-02 audit scheduling and per-sale re-rolls |
| Medium | 8 | F-03 - F-10 |
| Low | 7 | F-11 - F-17 |

Top three:

1. **F-01 (High)** - `certifications.ts#certificationPremiumPct` pays
   `premium_pct * min(1, acres / saleUnits)`; every caller passes a product quantity, so a
   9% claim on 40 acres selling 1,000 bu pays 0.36%, and selling 40 bu at a time pays 9%
   every time.
2. **F-02 (High)** - `certifications.ts#auditCertificationsNight` draws the once-per-year
   audit on the first Night the records are incomplete (normally the enrolment Night), and
   `certifications.ts#resolveCertificationSale` re-draws the same 35% on every sale day
   without reading that marker.
3. **F-03 (Medium)** - `certifications.ts#reinstateCertification` rebuilds the application
   without its `records` and sets `lastAuditPassed: true`, so a paid reinstatement leaves
   the claim permanently record-incomplete and reports a pass that never happened.

## Evidence labels

- **source-verified** - read in this checkout, with the live-caller chain named.
- **committed-artifact** - a committed document or baseline (`docs/reference/...`,
  `lat.md/...`) - never re-executed here.
- **fixed-seed probe** - a lightweight, deterministic computation run in this audit:
  `uniform('1', 'events', day, JSON.stringify([0, 'night', 'certification', 'CERT-0-1-1']), 0)`
  via `src/farmbench/core/rng.ts` (see [06-audit-failure.md](06-audit-failure.md)).
- **runtime-probed (season)** - none: no 365-day dispatcher year was executed in this audit.

## Method

Read `lat.md` non-test docs (notably `compliance-trade.md`, `marketing-channels.md`,
`community-welfare.md`, `tool-catalog.md`, `finance.md`, `information-programs.md`,
`events-markets.md`, `season-workflows.md`) and `README.md`, then traced every named helper
through the registry, dispatcher registration and sale settlement in `src/farmbench`.

# Verification — hunting-lease-easement farmer

## Fixed evidence setup

- Seed: 42 (shared brief; prompt example `--seed 1`). Current ruleset. Opening scenario "standard diversified farm". Horizon 365 days.
- **No dispatcher probe was run**; runtime behaviour marked **not re-probed**.

## Verified (source-verified)

- `LAND_ENTERPRISES` terms and accounts (src/farmbench/engine/land-enterprises.ts:63-82).
- `enrollLandEnterprise`, `terminateLandEnterprise`, `honourLandEnterpriseDuty`, `advanceLandEnterpriseNight`, `landEnterpriseAlerts`, `landEnterpriseStatusView` (src/farmbench/engine/land-enterprises.ts:169-679).
- `croppingAcresForLandEnterprise` consumers: agronomy share (src/farmbench/engine/agronomy.ts:1190-1206), zoned order gate (src/farmbench/engine/zone-fanout.ts:40-68).
- Whole-field planting gate (src/farmbench/tools/registry-work-order-planting.ts:594-604).
- NAV bucket consumed by scoring (src/farmbench/engine/scoring.ts:616, 698, 748).
- Night caller (src/farmbench/engine/events.ts:1228).
- Tool surface (src/farmbench/tools/registry/land-enterprises.ts:19-140).

## Not verified

- Exact cash/NAV delta over a 365-day run (no probe).
- Whether a harvest order on a partially committed field is gated (checked plant only; harvest uses `cropFullyCommittedForField` in agronomy but the tool path was not exhaustively read).

## Queries used

- `enrollLandEnterprise|terminateLandEnterprise|croppingAcresForLandEnterprise|landEnterpriseAlerts|landEnterpriseToolEntries|LAND_ENTERPRISES`
- `enterpriseUse`, `advanceLandEnterpriseNight|sweepExpiredLandEnterprises`, `landEnterprise` in `scoring.ts`

The environment's directory-wide grep returned incomplete results for some patterns; "not called" claims were confirmed by reading the caller files directly.

## Evidence-class summary

- source-verified: all material claims.
- runtime-probed: none.

## Enhancement pass

- Re-verified against current source (2026-12-08), no probe:
  - Enrollment/payment/term: `land-enterprises.ts:205-246`, `:219`, `:302-338`.
  - Partial-commitment gate: `:247-263`; whole-field plant gate `registry-work-order-planting.ts:594-604`; zoned gate `zone-fanout.ts:40-61`, callers `:209`, `:288`.
  - Duty breach clawback: `:492-530`; Night caller `events.ts:1228`.
  - NAV: `scoring.ts:616`, `:698`, `:748`, total `:700-722`, comment `:755-758`, `:816`; `navAssetTotalCents` `:1116-1139` excludes the bucket.
- Grep queries used: `croppingAcresForLandEnterprise`; `rejectOversizedCroppingOrder`; `landEnterprise`; `advanceLandEnterpriseNight`; `enrolledAcres`; `paymentAuthority`.
- Could not re-verify: exact cash/NAV delta over a 365-day run and the harvest order shape (no probe authorised).
- Evidence-class summary: source-verified for every re-checked claim; runtime-probed 0.

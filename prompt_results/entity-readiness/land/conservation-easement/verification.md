# Verification

## Fixed evidence setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon
365 days. No dispatcher probe authorized; runtime **not re-probed**.

## Verified (source-verified)

- `LAND_ENTERPRISES.conservation_easement` loads with rate 6,500¢/acre, duty day
  120, payment day 30, cropping restriction (`land-enterprises.ts:64-72`).
- `croppingAcresForLandEnterprise`/`croppingAcresZoneIds` reduce acres in
  `zone-fanout.ts:45,67` and `agronomy.ts:1194,1204,2100`.
- `enrollLandEnterprise` validates acres, caps records, blocks same-year
  duplicates, mints a unique id, and books a state-derived payment once
  (`land-enterprises.ts:169-299`).
- `terminateLandEnterprise` restores acres and claws back 20% once
  (`:341-406`).
- Duty honour is a real tool and breach is clawed back in Night
  (`:409-562`, `events.ts:1228`).
- NAV excludes the payment bucket to avoid a cash double count
  (`scoring.ts:107,698,748`).
- Tools are provider-visible with aliases (`tools/registry/land-enterprises.ts`).

## Could not verify

- Any runtime cash/NAV number (no probe).
- Whether the easement should reduce land market value (intent not documented).

## Commands / queries used

- grep-tool searches over `src` for `croppingAcresForLandEnterprise`,
  `croppingAcresZoneIds`, `enrollLandEnterprise`, `terminateLandEnterprise`,
  `advanceLandEnterpriseNight`, `landEnterpriseNavBucket`, `honourLandEnterpriseDuty`,
  `paymentDueDay`, `EARLY_EXIT_CLAWBACK_SHARE`.
- Targeted `read` of `land-enterprises.ts`, `ledger.ts`,
  `tools/registry/land-enterprises.ts`, `scoring.ts`.

## Evidence-class summary

source-verified: all findings. committed-artifact: none. runtime-probed: none.
historical: none relied on.

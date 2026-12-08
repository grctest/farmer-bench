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

## Enhancement pass

Re-read `engine/land-enterprises.ts` end to end and re-checked each cited symbol against current source (no tests, harness, model provider or lat CLI run; runtime not re-probed).

- F-01 confirmed: `paymentDueDay` is written at `land-enterprises.ts:218` and published at `:104`, but a grep over `src/farmbench` finds no reader.
- F-02 confirmed: the existing-use guard at `:196-204` reads `state.fields`, while `swept.fields` is computed at `:178`.
- F-03 confirmed: `scoring.ts:604` prices owned land at market value (`:1223-1233`); the `landEnterpriseReceivable` bucket (`:698`) is excluded from NAV `total` (`:700-722`). Whether easement acres should be marked down remains an intent question.
- NEW-01: `advanceLandEnterpriseNight` (`:492-530`) caps the breach clawback at cash and still marks the duty breached, so the remainder can never be collected.
- Could not verify: any runtime cash/NAV figure, or the intent behind the land-value treatment (no dispatcher probe authorized).

Queries / reads used in this pass: read of `engine/land-enterprises.ts:1-719`; grep of `paymentDueDay`, `landEnterprise|landMarketValueCents|landEnterpriseNavBucket` in `engine/scoring.ts`, and `croppingAcresForLandEnterprise|croppingAcresZoneIds` across `src/farmbench`; read of `engine/scoring.ts:590-769,1215-1264`.

Evidence-class summary for the enhancement pass: source-verified for every disposition; committed-artifact none; runtime-probed none; historical none.

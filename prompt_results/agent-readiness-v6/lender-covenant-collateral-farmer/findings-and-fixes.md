# Findings and fixes — lender-covenant and collateral farmer (re-run 2026-11-29)

**Current source HEAD `b170effb`.** `lender.ts` (+49 since prior), `finance-credit.ts` (+23) and the credit/calibration owners re-opened; every prior finding re-verified. Regression scenarios **proposed, not executed**. Evidence **source-verified** unless labelled. Persona: seed `--seed 1` (not executed), `standard`, default opening, 365 days.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| M-43-1 | Medium | 3 | `eligibleCollateralFromState` hardcodes `livestockWithIdCents:0` and `insuredGrowingCropCents:0` (`lender.ts:163,165`); those advertised classes cannot raise `borrowingBaseFromState:171`. `ownedLandEquityCents` is now derived from owned parcels (`:154`). | src/farmbench/engine/lender.ts#eligibleCollateralFromState:143 / #borrowingBaseFromState:171 | source-verified | Derive livestock collateral from identified herds and insured growing crops from program/insurance state. | An identified herd increases the borrowing base. | A caller cannot inflate the base by claiming unregistered livestock. |
| M-43-2 | Medium | 3 | Pledge notice id `NOTICE-PLEDGE-<year>-<day>-${applications.length}` and lien-release id `NOTICE-LIEN-RELEASE-...-${applications.length}` (`finance-credit.ts:741,828`) reuse an id when a release is followed by a re-pledge on the same day. A monotonic `credit_request_seq` already exists (`:351,438`). | src/farmbench/tools/registry/finance-credit.ts:741 / :828 | source-verified | Use the canonical monotonic credit sequence for pledge/lien notice ids. | Two pledges on one day have distinct notice ids. | A release and re-pledge do not suppress the second notice. |
| E-43-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; committed reference belongs to the scripted driver. | `docs/reference/scripted-year-baseline.json` (committed-artifact) | committed-artifact / source-only | Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare clean, breached and denied credit NAV. | Covenant keeping yields higher persona NAV than breach. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **M-43-1 — STILL OPEN (source-verified).** Hardcoded zero classes unchanged at `lender.ts:163,165`.
- **M-43-2 — STILL OPEN (source-verified).** Array-length notice ids unchanged at `finance-credit.ts:741,828`.
- **M-43-3 — FIXED (re-verified).** `lenderReadoutExtras:1106` exposes `guaranteePricingCents:1032` with `feeCents`; `get_lender_status` threads caller `guaranteePct`.
- **L-43-4 — FIXED (re-verified).** `lenderPackageStatus:99` is the single helper called at `finance.ts:301,1130` and `finance-credit.ts:585`.

## Now-fixed items
M-43-3 (guarantee fee preview) and L-43-4 (duplicate package-status path). **source-verified.**

## Not re-probed
No dispatcher run, `bun test`, check chain, script or live provider was executed; no runtime success or persona profitability claimed.

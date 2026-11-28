# Findings and fixes — lender-covenant and collateral farmer

**Re-run metadata:** Re-derived from current source at commit `b22a8a34` (2026-11-28). Every prior finding's exact symbol was re-opened in its current owner (`guaranteePricingCents` → `lender.ts`, `creditDecision`/`creditRateBps` → `credit.ts`). Regression scenarios are **proposed, not executed**. Evidence is **source-verified** unless labelled otherwise. Persona params: seed `--seed 1` (not executed), `standard` rulesetId, default opening, 365-day horizon.

| ID | Severity | Stage | Grounded finding (current source) | Exact current source path / symbol | Evidence | Exact proposed fix | Positive regression (proposed) | Negative regression (proposed) |
|---|---|---|---|---|---|---|---|---|
| M-43-1 | Medium | 3 | `eligibleCollateralFromState` hardcodes `livestockWithIdCents:0` and `insuredGrowingCropCents:0` (`lender.ts:158-165`); those advertised classes cannot raise `borrowingBaseFromState`. `ownedLandEquityCents` is now derived from owned parcels. | src/farmbench/engine/lender.ts#eligibleCollateralFromState:141 / #borrowingBaseFromState:169 | source-verified | Derive livestock collateral from identified herds and insured growing crops from program/insurance state. | An identified herd increases the borrowing base. | A caller cannot inflate the base by claiming unregistered livestock. |
| M-43-2 | Medium | 3 | Pledge notice id `NOTICE-PLEDGE-<year>-<day>-${applications.length}` and lien-release id reuse the array length (`tools/registry/finance-credit.ts:726,813`), so a release followed by a re-pledge on the same day reuses an id. A monotonic `credit_request_seq` already exists for scheduled disbursements in the same handler. | src/farmbench/tools/registry/finance-credit.ts:726 / :813 | source-verified | Use the canonical monotonic credit sequence id already used for scheduled disbursements for pledge/lien notice ids. | Two pledges on one day have distinct notice ids. | A release and re-pledge do not suppress the second notice. |
| E-43-1 | Economic (not verifiable) | 7 | No fixed-seed persona run; the published reference belongs to the scripted driver. | committed-artifact / source-only | committed-artifact | Authorize a fixed-seed 365-day persona probe recording `seed`, `rulesetId`, opening scenario and horizon; compare clean, breached and denied credit NAV. | Covenant keeping yields higher persona NAV than breach. | Seed-1 reference loss is not attributed to this persona. |

## Re-statused prior findings

- **M-43-1 — STILL OPEN (source-verified).** Hardcoded zero collateral classes unchanged at `lender.ts:158-165`.
- **M-43-2 — STILL OPEN (source-verified).** Array-length notice ids unchanged at `finance-credit.ts:726,813`.
- **M-43-3 — FIXED (source-verified).** `lenderReadoutExtras` (`:1081-1116`) returns `extras.guarantee` via `guaranteePricingCents` including `feeCents`; `get_lender_status` passes caller `guaranteePct` (`:1095`) and exposes the object (`:1174`).
- **L-43-4 — FIXED (source-verified).** `lenderPackageStatus` is a single engine helper called from `finance.ts:294,1099` and `finance-credit.ts:570`; no divergent duplicate implementation.

## Now-fixed items (resolved since earlier audits, re-verified current)

- M-43-3 (guarantee fee preview) and L-43-4 (duplicate package-status read path) — fixed and re-verified. **source-verified.**

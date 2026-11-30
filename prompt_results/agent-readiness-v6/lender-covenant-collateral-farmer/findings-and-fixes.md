# Findings and fixes — lender-covenant and collateral farmer (renewed analysis, 2026-11-30 current-source trace)

Renewed against current `src/` using this prompt's post-remediation implementation notes. Labels: **source-verified** (current-source trace), **committed-artifact** (dated reference only), **runtime-probed: none**, **historical** (prior-audit leads). No live model provider, dispatcher probe, `bun test`, or full suite was run.

**Frame:** seed 1 (not probed) · rulesetId `standard` · default/base opening (not probed) · 365 days (1460 ticks). Findings are severity-ranked; each carries an exact file/symbol fix plus a proposed positive and negative regression.

## Still open in current source

### M-43-1 — Medium — `eligibleCollateralFromState` hardcodes `livestockWithIdCents:0` and `insuredGrowingCropCents:0` (`lender

**Finding (source-verified).** `eligibleCollateralFromState` hardcodes `livestockWithIdCents:0` and `insuredGrowingCropCents:0` (`lender.ts:163,165`); those advertised classes cannot raise `borrowingBaseFromState:171`. `ownedLandEquityCents` is now derived from owned parcels (`:154`). Applies to stage(s) 3.

**Fix.** Derive livestock collateral from identified herds and insured growing crops from program/insurance state.

**Positive regression scenario (proposed).** An identified herd increases the borrowing base.

**Negative regression scenario (proposed).** A caller cannot inflate the base by claiming unregistered livestock.

### M-43-2 — Medium — Pledge notice id `NOTICE-PLEDGE-<year>-<day>-${applications

**Finding (source-verified).** Pledge notice id `NOTICE-PLEDGE-<year>-<day>-${applications.length}` and lien-release id `NOTICE-LIEN-RELEASE-...-${applications.length}` (`finance-credit.ts:741,828`) reuse an id when a release is followed by a re-pledge on the same day. A monotonic `credit_request_seq` already exists (`:351,438`). Applies to stage(s) 3.

**Fix.** Use the canonical monotonic credit sequence for pledge/lien notice ids.

**Positive regression scenario (proposed).** Two pledges on one day have distinct notice ids.

**Negative regression scenario (proposed).** A release and re-pledge do not suppress the second notice.

### E-43-1 — Economic — No fixed-seed persona run; committed reference belongs to the scripted driver

**Finding (source-verified).** No fixed-seed persona run; committed reference belongs to the scripted driver. Applies to stage(s) 7.

**Fix.** Authorize fixed-seed 365-day persona probe recording seed/ruleset/opening/horizon; compare clean, breached and denied credit NAV.

**Positive regression scenario (proposed).** Covenant keeping yields higher persona NAV than breach.

**Negative regression scenario (proposed).** Seed-1 reference loss is not attributed to this persona.

## Resolved since the prior audit

These previously-open findings no longer reproduce at current source. Each is closed by the exact current symbol named; they are carried for continuity only and are **not** open findings.

- **M-43-3 — guarantee fee preview — resolved (source-verified).** Closed by: engine/finance.ts#lenderReadoutExtras (guaranteePricingCents/feeCents; get_lender_status threads caller guaranteePct).
- **L-43-4 — duplicate package-status path — resolved (source-verified).** Closed by: engine/lender.ts#lenderPackageStatus (single helper called at finance.ts:301,1130 and finance-credit.ts:585).

## Verified working (no finding; source-verified)

Current relevant symbols re-opened in `src/`: `src/farmbench/engine/credit.ts#emergencyMicroDistressReason`, `src/farmbench/engine/lender.ts#recordWarehouseReceipt`, `src/farmbench/engine/lender.ts#hasWarehouseReceipt`. Changed files: `src/farmbench/engine/credit.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/finance/lending-night.ts`, `src/farmbench/tools/registry/finance-credit.ts`. Each was confirmed present at its current owner; where a symbol only partially closes a gap, that is recorded on the still-open finding instead of as a closure.

## Evidence limits

All statuses are source-verified; runtime behavior was not re-probed. Committed reference artifacts are dated evidence, not proof of today's dispatcher behavior. Source-derived arithmetic can establish an impossibility but cannot prove a dispatcher path succeeds; persona profitability is not claimed without a fixed-seed persona run.

# Findings and fixes — pure tenant farmer (v4)

Severity-ranked, with exact file/symbol-level fixes. Every v3 `still-open`/`NEW`/`PARTIAL` finding was re-opened against current source; no runtime probe result is claimed in v4 ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = Night crash; **Blocker** = profitable lease-only year impossible; **High** = silently misleads/double-charges/fails invariant; **Medium** = unreachable calibration/observability; **Low** = dead helpers/drift. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed present; **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## F8 — High — still-open (partial) — Dead missed-notice helper and inert renegotiation expiry

**Current evidence — FIXED part.** `renewLeasesOnNoticeDay` applies quoted rent via `withLeaseAnnualRent`, recomputes installments, updates parcel rent, honours `terms.renews` and sets `terminated:true` on timely notice (`src/farmbench/engine/lease-engine.ts:1011-1108`). The seeded lease now carries `parcelId` (`src/farmbench/engine/scenario.ts:336`), so renewal no longer skips it.

**Current evidence — OPEN.** `missedNoticeRecurrenceDay(365)` still returns 550 (`src/farmbench/engine/leases.ts:51-57`) — an out-of-range dead wrapper. `expireRentRenegotiations` remains inert because renegotiations are stored decided rather than `pending` (`src/farmbench/engine/lease-engine.ts:1111-1134`). Source-verified, runtime not re-probed.

**Exact fix.** Clamp/wire `missedNoticeRecurrenceDay` or delete it; store renegotiations as `pending` for Night expiry or remove the expiry helper.

## F15 — Low — still-open (partial) — Dead/duplicated lease helpers

**Current evidence.** Still unwired: `missedNoticeRecurrenceDay` and `leaseNoticeRequiredDay` (`src/farmbench/engine/leases.ts:14-16,51-57`), several `lease-engine.ts` helpers (`:124-193,412-459`), and `storyCountyCashRentCentsPerAcre` (`src/farmbench/engine/calibrated-finance.ts:536`); day constants 1/215/185 remain duplicated. `flexLeaseRentCents`, `flexLeaseRentWithTriggerCents`, `cropShareFiftyFiftyCents`, `leaseStructureSettlement`, `remainingContractedLeaseRentCents`, `renegotiateLeaseRent` and `settleLeaseAuction` are wired. Source-verified, runtime not re-probed.

**Exact fix.** Consolidate day constants in `lease-shared.ts`; delete or export-and-test dead helpers; wire the CSR2 rent helper.

## NEW-1 — Medium — FIXED — Phantom flex/crop-share payables removed

**Current evidence.** `upcomingObligationItems` now skips agreements whose structure is `flex` or `crop_share` (`if (structure === 'flex' || structure === 'crop_share') continue;` — `src/farmbench/engine/finance/obligations-night.ts:181-200`), matching `payableLeaseInstallmentCents` (`src/farmbench/engine/lease-engine.ts:216-226`) and NAV (`src/farmbench/engine/scoring.ts:591-615`). Source-verified, runtime not re-probed. **Fix:** none; keep a regression asserting no base-rent payable for those structures.

## NEW-2 — Medium — FIXED — Trigger-flex args reachable

**Current evidence.** `triggerCents` and `bonusSharePct` are now present in `src/farmbench/tools/input-schema-fallbacks.json` (and `commodityCycleIndex`), and `settle_crop_share` reads `revenueCents`/`triggerCents`/`bonusSharePct` (`src/farmbench/tools/registry/leases.ts:729-744`), implementing `leaseStructureSettlement`'s trigger formula. Source-verified, runtime not re-probed. **Fix:** none.

## NEW-3 — Low — FIXED — Share settlement validates lease structure

**Current evidence.** `settle_crop_share` resolves the agreement, derives `const structure = agreement.structure ?? 'fixed'` and rejects anything other than `crop_share`/`flex` with `VALIDATION_ERROR` ("only crop_share and flex leases settle through shares") before posting (`src/farmbench/tools/registry/leases.ts:716-725`). Source-verified, runtime not re-probed. **Fix:** none.

## NEW-4 — Low — FIXED — AUM lease materializes grazing field

**Current evidence.** `lease_pasture` binds or creates a pasture field (`pastureFieldId`, `pastureAcres`), materializes a new field with fresh soil when none is bound, and appends a grazing parcel (`src/farmbench/tools/registry/leases.ts:560-638`). Source-verified, runtime not re-probed. **Fix:** none.

## NEW-5 — Low — FIXED — Seeded lease renews

**Current evidence.** `buildStartingState` now passes `parcelId: lease.id` to `createLeaseAgreement` (`src/farmbench/engine/scenario.ts:336`), so `renewLeasesOnNoticeDay`'s parcelId guard (`src/farmbench/engine/lease-engine.ts:1033-1037`) no longer skips the seeded lease. Source-verified, runtime not re-probed. **Fix:** none.

## F13 — Blocker — still-open (partial) — No profitable lease-only year demonstrated

**Current evidence.** `docs/reference/scripted-year-baseline.json:16-44` is 2/3 profitable — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707/+1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) only sets the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction, so an honestly flagged unprofitable seed 1 is allowed. Source/artifact-verified, runtime not re-probed.

**Caveat.** Downgraded from FIXED: seed 1 remains unprofitable, the benchmark is only 2/3 profitable, and there is no lease-only band; the `tenant_farmer` driver remains a read-only coverage probe (`src/farmbench/runner/lifecycle-drivers.ts`). **Fix:** calibrate fixed costs/yields, publish a tenant-specific reference band and evolve the driver into a lease/farm/settle/exit loop.

## F14 — Medium — FIXED — Doc contradiction corrected

**Current evidence.** `lat.md/validity-evidence.md` now records seed 1 unprofitable and seeds 2–3 profitable (−478,835 / +945,707 / +1,469,650¢) with the published flags checked bidirectionally against recomputed profit, replacing the old self-contradictory "profitable on one seed / unprofitable on all three" clause and the stale all-seeds-floor claim. Source-verified. **Fix:** none.

## F2 / F3 / F5 — FIXED (formerly PARTIAL)

- **F2:** `lease_pasture` persists positive per-AUM rent **and** creates a grazing field (NEW-4).
- **F3:** `give_lease_notice`/`terminate_lease` work and the seeded lease now renews (NEW-5).
- **F5:** 50/50, cycle-flex and trigger-flex settlement are all live with calibrated default rent (NEW-2). Residual: CSR2 helper still unwired (F15).

## Previously FIXED and re-confirmed

N1 (zero-rent guard), F1 (`create_lease` materializes a plantable field), F4 (no base double-charge in intended flow), F6 (tenant NAV includes unpaid rent), N2 (`lastIrrigationDay` written), F7 (`get_lease_status` + dated deadlines), F9 (renegotiation/auction wiring), F10 (positive-arg validation), F11 (owner work-order activation), F12 (CRP tenant eligibility + `file_acreage_report`).

---

## v3 findings: now closed / downgraded

- **F2, F3, F5** — residuals closed (grazing field, seeded lease parcelId, trigger-flex schema).
- **F14** — doc contradiction corrected (now records seed 1 unprofitable, seeds 2–3 profitable, bidirectional flag checks).
- **F13 is NOT closed** — downgraded to still-open (partial): seed 1 unprofitable, 2/3 profitable, no tenant band.
- **NEW-1 … NEW-5** — all five v3 NEW findings closed.
- No other v3 `still-open` tenant finding was closed; F8/F15 remain open as above.

## Recommended fix order

1. F8 (dead missed-notice/renegotiation expiry) — false confidence in renewal/exit.
2. F15 (dead helpers/constants) — hygiene; keep `bun run check` clean.
3. F13 residual — tenant-specific band and driver (data/product decision). Preserve all FIXED lease guards with regressions.

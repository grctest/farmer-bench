# Stage 2 — Enrollment

**Question:** does enrollment book cash into `gov_payments` and `other_income` and set `field.enterpriseUse`?

## What the design promises

`lat.md/land-water.md#Reconsidered land enterprises`: each enterprise "pays into a named ledger account (`gov_payments` or `other_income`) and posts an obligation notice", and the easement "takes easement acres out of crop development through `field.enterpriseUse`". `lat.md/finance.md#Ledger`: every movement is a balanced posting against `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS`.

## What exists

- `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (198-331):
  - rejects unknown kind (`UNKNOWN_PRODUCT`), unknown field (`UNKNOWN_FIELD`), non-finite/zero/over-field acres (`VALIDATION_ERROR`), a 13th active enrollment (`RECORD_CAP_EXCEEDED`, cap 12 from `src/farmbench/engine/state/foundation-seams.ts#FOUNDATION_BOUNDS.maxLandEnrollments`), a second active enrollment on the field, or a second cycle in the same field-year (`PRECONDITION_FAILED`);
  - prorates: `round(acres × band × remainingDays / 365)` (233-236);
  - posts a balanced entry `profile.accountId` credit / `cash` debit under once-key `land-payment:<id>` (258-275), then sets `finance.cashCents` from the ledger (299-302);
  - writes `enrolledAcres` for restricting kinds and sets `enterpriseUse: 'conservation_easement'` only when `croppingAcresForLandEnterprise(...) <= 0` (276-292);
  - records a notice (`Easement Stewardship` / `Hunting Lease Safety`) and a single duty with `firstDutyDueDay(120|90, enrolledDay)` (249-256).
- `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` passes `fieldId|field_id`, `kind` and `acres`; no rate argument is read.

Fixed-seed probes (seed `1`, day 1):

```
partial easement, 39.99 of 40 ac: OK, amountCents 259,935,
  enrolledAcres 39.99, enterpriseUse absent,
  cashDelta 259,935, navDelta 259,935, gov_payments 259,935
full easement, 40 ac:          OK, enterpriseUse 'conservation_easement', enrolledAcres 40
hunting lease 10 ac:           OK, amountCents 25,000, other_income 25,000
```

## What works

- Both accounts are real: the easement credits `gov_payments`, the hunting lease credits `other_income`, and cash is derived from the ledger rather than incremented independently.
- The posting is once-keyed (`land-payment:<enrollment id>`), so a replay or a Night pass cannot rebook it (the payment-due-day Night is a no-op, as pinned by `tests/land-enterprise-gates.test.ts`).
- The payment is prorated honestly for late enrollment, and a caller cannot supply a per-acre rate: the handler reads only `fieldId`, `kind` and `acres`.
- Duplicate and same-year re-enrollment are refused, and the cap on active enrollments is enforced.

## What is broken or missing

1. **`enterpriseUse` is set only for a whole-field easement, so a nearly-full easement is a paid no-op.** Enrolling 39.99 of 40 acres pays 259,935 cents (99.98% of the full band) yet leaves `enterpriseUse` undefined and `croppingAcresForLandEnterprise` at 0.01. The field stays fully plantable (the follow-up `plant_field` call reached seed-rate validation, i.e. it passed the `enterpriseUse` gate at `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` line 678). The tool description promises the easement "removes cropping"; that is only true at exactly `acres == field.acres`.
2. **No tenure or landlord-consent gate.** The only opening field is on the leased parcel `home_place_40` (`tenure: 'leased'`), yet the probe enrolled it and paid the tenant. The CRP path requires an owned parcel or an active lease plus consent (`src/farmbench/tools/registry/leases.ts#enroll_crp`, 2121+), while `enrollLandEnterprise` never reads `state.leases` or parcel tenure.
3. **No exclusivity against other field uses.** `enrollLandEnterprise` checks only `field.enterpriseUse`. It does not check `field.energyUse`, `field.pastureAcres`, an existing pond (`fishPondForField`), a perennial block, or a standing crop. `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (683-704) conversely checks only `energyUse`, so easement + energy can be stacked in either order, and pasture/crop can continue under a full easement.
4. **No cross-check with CRP or other program markers.** `enroll_crp` persists `crp:<parcelId>` in `programsState.applications` (`src/farmbench/tools/registry/leases.ts#enroll_crp`), and `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (349+) pays CRP rent into `gov_payments` independently. A conservation easement can be enrolled on the same acres, paying twice for the same land use. (Full runtime stacking needs a held `program_eligible` parcel; the opening farm has none, so this is a code-path finding.)
5. **The advertised schema cannot express the call.** `exportToolSchemas()['enroll_land_enterprise']` (fixed-seed probe) declares 17 keys including `acres`, `field_id` and unrelated operations keys (`benchmarkRevenueCentsPerAcre`, `cancelFeeCents`, `insuredAcres`, `pasture_acres`…) but **not `kind`**, and there is no `required` list. A call using only advertised keys returns `UNKNOWN_PRODUCT` with `kind: ''`. The `kind` argument works only because dispatch validation is permissive for this schema-less tool; a native tool-caller has no way to know it exists.
6. **Advertised price/fee keys are silently ignored.** Passing `benchmarkRevenueCentsPerAcre: 999999`, `feeCentsPerUnit: 999999` and `cancelFeeCents: 1` changes nothing (the probe still paid exactly 25,000 cents for 10 hunting-lease acres) and the response echoes no `ignoredArgs`, contrary to the ignored-argument policy in `lat.md/tool-domains.md`.
7. **`paymentDueDay` is dead metadata.** It is persisted on the enrollment and published in bands, but no engine path reads it for settlement: `paymentAuthority` is `'enrollment'`, and the payment is a one-shot upfront amount. There is no recurring annual payment and no renewal: `expiresYearIndex` equals the enrollment year, so the enterprise silently ends at the year boundary and must be manually re-enrolled.

## How to fix

- In `#enrollLandEnterprise`, treat any restricting enrollment as committing the field: set `enterpriseUse` whenever `enrolledAcres > 0` (or gate the enrolled acres through the planting/harvest acre checks below), and refuse an easement that does not cover the field unless the croppable remainder is enforced.
- Add a tenure/consent gate: refuse unless the field's parcel is owned or the active lease records landlord consent (mirror the `enroll_crp` rules).
- Add mutual-exclusion checks for `energyUse`, `pastureAcres`, ponds, perennial blocks and (optionally) standing crops in both `enrollLandEnterprise` and the other enterprise writers.
- Refuse an easement while `programsState.applications` holds `crp:<parcelId>` for the field's parcel (and vice versa in `enroll_crp`).
- Fix the provider schema at its root: `src/farmbench/tools/registry.ts#mutationToolArgKeys` (391-413) drops a key unless its words appear in the description/name/action. Either name `kind`, `fieldId` and `enrollmentId` explicitly in the `landEnterpriseToolEntries` descriptions, or add a protected-key set for tool identifiers. Add `REQUIRED_TOOL_ARGS` entries in `src/farmbench/tools/registry.ts` (491+): enroll → `field`, `kind`, `acres`; terminate/honour → `enrollmentId`.
- Echo unused advertised keys in `ignoredArgs`, or remove them from the fallback vocabulary for these tools.
- Either read `paymentDueDay` in a recurring settlement or drop it from the published band to avoid implying a schedule that does not exist.

## Evidence

- `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (198-331), `#publishedLandEnterpriseBands`.
- `src/farmbench/tools/registry.ts#fallbackInputSchema` (434-465), `#mutationToolArgKeys` (391-413), `REQUIRED_TOOL_ARGS` (491).
- `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (678-688).
- `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (683-704); `src/farmbench/tools/registry/leases.ts#enroll_crp` (2121); `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (349).
- Fixed-seed probes described above (seed `1`).

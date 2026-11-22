# Stage 2 — Enrollment

Both enrollment routes are real state mutations that book cash, but neither is actually gated by a performed stewardship practice. The carbon program accepts an optional, unchecked `fieldId`; the land-enterprise easement pays immediately and marks the field, yet its cropping restriction is not enforced at `plant_field`. This is the paperwork half of "paper enrollment."

## What works

- `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts:1236-1334`) looks up the catalog program, calls `ecosystemEnrollmentRecord` (`src/farmbench/engine/ecosystem-markets.ts:101-134`, which enforces `ecosystemPracticeEligible` at `:56-67`), charges the registry fee with a balanced `professional_fees` debit / `cash` credit posting (`:1295-1314`), updates `finance.cashCents`, and appends a persisted record (`:1315-1331`). For `eco-carbon-cover` on 40 acres the fee is 14,000¢ ($140).
- `enroll_land_enterprise` (`src/farmbench/engine/land-enterprises.ts:115-224`) is wired to `enroll_land_enterprise` in `src/farmbench/tools/registry/land-enterprises.ts:21-45`. It validates field existence, `0 < acres <= field.acres`, the record cap and duplicate enrollment (`:125-141`), books `gov_payments`/`other_income` credit against `cash` debit (`:172-188`), writes `enterpriseUse: 'conservation_easement'` for restricting enterprises (`:189-195`), and returns a new state with enrollment + notice (`:196-223`). `terminate_land_enterprise` is separately wired at `:48-68` with a real 20% clawback (`land-enterprises.ts:262-325`). [[lat.md/land-water#Reconsidered land enterprises]]
- Easement acres really stop growing crops: `createAgronomySystem` skips fields whose `enterpriseUse` is set (`src/farmbench/engine/agronomy.ts:546` and `:1180`), matching [[lat.md/land-water#Reconsidered land enterprises]].
- Expired land enrollments are swept and the restriction lifted by `sweepExpiredLandEnterprises` (`land-enterprises.ts:227-259`), called from `advanceLandEnterpriseNight` (`:390-475`) via `createEventSystem` (`src/farmbench/engine/events.ts:255`). Night duty breaches debit real cash (`:408-466`).

## What is broken or missing for an AI agent

- **Ecosystem enrollment has no field-state gate.** `ecosystemEnrollmentRecord` only checks that `practice === program.practice` and `program.eligible_crop_ids.includes(cropId)` (`ecosystem-markets.ts:61-66`). `fieldId` is optional (`:120`) and the tool makes it optional too (`advanced-systems.ts:1262-1264`). Acres are never compared with a real field's acreage, and no cover-crop, nutrient-management or habitat-strip record is read. A fieldless, practice-free enrollment pays identically to a real one.
- **`enrollLandEnterprise` gates on `enterpriseUse`, not on practice or crop.** Its only field precondition (`land-enterprises.ts:142-150`) rejects a field already carrying `enterpriseUse`; it does not reject a field with an active `cropStand`, and no stewardship duty is required to collect the 6,500¢/acre easement payment (`:151-188`). [[lat.md/environmental-systems]] documents stewardship constraints elsewhere, but none are consulted here.
- **`plant_field` accepts an easement field.** The `FIELD_OCCUPIED` gate (`src/farmbench/tools/registry-work-order-planting.ts:129-137`) checks only `field.cropStand`; there is no `enterpriseUse` check. An agent can enroll an easement, then plant that field — seed is consumed and a stand is created that `createAgronomySystem` will never develop (`agronomy.ts:546`), a silent dead end.
- **No duty-affirmation tool.** `honourLandEnterpriseDuty` (`land-enterprises.ts:328-387`) applies the acknowledgment and a notice, but a full repo scan finds no caller; `landEnterpriseToolEntries` (`registry/land-enterprises.ts:17-90`) exposes only enroll, terminate and status. The agent can be clawed back for an unhonoured duty but cannot honour it.
- **Two competing enrollment narratives.** `[[lat.md/enterprise-economics#Enterprise economics]]` still says hunting leases and easements are "out of scope", while [[lat.md/land-water#Reconsidered land enterprises]] says they are live; the tool registry agrees with land-water. [[lat.md/tool-catalog#Field and animals]] lists the group without mentioning the duty gap.
- **`enterpriseUse` is read by only two subsystems.** Repo-wide scan: `land-enterprises.ts`, `agronomy.ts:546,1180` and `animal-enterprises.ts:383` (pond gate). It does not block planting, spraying, harvest or most other field actions.

## How to fix

- In `ecosystemEnrollmentRecord` (`ecosystem-markets.ts:101-134`), require a real `fieldId`, resolve it from `FarmState`, validate `acres <= field.acres`, and require program-specific practice evidence (an operations-log entry or a field `practiceFlags` bit) before creating an `enrolled` record; return a domain rejection with `enablingTool` when missing.
- In `enrollLandEnterprise` (`land-enterprises.ts:115-224`), reject fields with an active `cropStand` when `restrictsCropping`, and require the stewardship duty to be acknowledged in the same call or a follow-up tool.
- Add an `honour_land_enterprise_duty` tool calling `honourLandEnterpriseDuty` (`land-enterprises.ts:328-387`) with `enrollmentId` and `dutyCode`, and add the same guard to `plant_field` / `createPlantingWorkOrder` (`registry-work-order-planting.ts:129-137`) so an easement field returns a domain rejection instead of eating seed.
- Reconcile the stale "out of scope" line in `[[lat.md/enterprise-economics#Enterprise economics]]` with `[[lat.md/land-water#Reconsidered land enterprises]]`.

## Evidence

Source-verified: `ecosystem-markets.ts:56-67,101-134`; `advanced-systems.ts:1236-1334`; `land-enterprises.ts:115-224,227-259,262-325,328-387,390-475`; `registry/land-enterprises.ts:17-90`; `agronomy.ts:546,1180`; `registry-work-order-planting.ts:129-137`; `events.ts:255`. Runtime probe unavailable (environment EIO); see folder README.

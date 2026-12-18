# Findings and fixes — hunting lease / conservation easement

Severity is ranked for an AI agent trying to run this enterprise in a scored 365-day season. Every finding cites a file/symbol pair and either its live-caller chain or a fixed-seed probe.

Legend: **H** = blocks or corrupts the loop, **M** = material mispricing/misleading surface, **L** = polish or long-horizon hygiene.

## Summary

| # | Sev | Finding | Primary symbol |
|---|---|---|---|
| 1 | H | Provider schemas omit `kind`/`enrollmentId` and have no required args | `src/farmbench/tools/registry.ts#mutationToolArgKeys` |
| 2 | H | 3 of 4 land tools never reach the 200-name text-prompt list | `src/farmbench/providers/prompt.ts#visibleToolNames` |
| 3 | H | Near-full easement pays ~full band with no cropping removal | `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` |
| 4 | H | The croppable-acre gate has no live caller | `src/farmbench/engine/zone-fanout.ts#planPlantFanout` |
| 5 | M | Breach + termination claws back 40%, history records 20% | `src/farmbench/engine/land-enterprises.ts#advanceLandEnterpriseNight` |
| 6 | M | Breach alert points at `enroll_land_enterprise` | `src/farmbench/engine/observe-alerts.ts` (4481) |
| 7 | M | One-directional exclusivity across field enterprises | `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` |
| 8 | M | No cross-check against CRP / program markers | `src/farmbench/engine/programs.ts` / `#crpRentalNight` |
| 9 | M | Enroll-then-terminate nets 80% of the payment | `src/farmbench/engine/land-enterprises.ts#terminateLandEnterprise` |
| 10 | M | Duty is a zero-cost acknowledgement | `src/farmbench/engine/land-enterprises.ts#honourLandEnterpriseDuty` |
| 11 | M | No tenure/landlord-consent gate (opening field is leased) | `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` |
| 12 | M | Advertised rate/fee keys silently ignored | `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` |
| 13 | M | Duty deadlines absent from the payable wall | `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` |
| 14 | L | `paymentDueDay` is dead metadata; no recurrence or renewal | `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` |
| 15 | L | `cycles` unbounded; natural expiry unrecorded | `src/farmbench/engine/land-enterprises.ts#LandEnterpriseState` |
| 16 | L | Refusals carry no `enablingTool` | `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` |
| 17 | L | Persona lens control arm calls `acres: 0` | `src/farmbench/runner/lifecycle-drivers-environmental.ts` (1703) |
| 18 | L | Desk view drops `cycles` | `src/_elysia/app/src/sessions/observation.ts#landEnterpriseDeskView` |
| 19 | L | No committed fixed-seed full-year evidence for the lens | `docs/reference/scripted-year-baseline.json` |

---

## H1. Provider schemas omit the identifiers the handlers need

**Where:** `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`; root cause `src/farmbench/tools/registry.ts#fallbackInputSchema` (434-465) → `#mutationToolArgKeys` (391-413); `REQUIRED_TOOL_ARGS` (491).

**What happens:** The keys surviving from `TOOL_ARG_KEYS_BY_NAME` are filtered by whether a word of the key appears in the tool description/name/action. `kind` (enroll) and `enrollmentId` (terminate/honour) are dropped. Fixed-seed probe of `exportToolSchemas()`:

```
enroll_land_enterprise: 17 keys, no kind, no required
terminate_land_enterprise: 7 keys, no enrollmentId
honour_land_enterprise_duty: 36 keys (duty_code only), no enrollmentId
get_land_enterprise_status: 7 keys
```

A call using only advertised keys returned `UNKNOWN_PRODUCT` with `kind: ''`; the same call with the hidden `kind` succeeded.

**Fix:** In `registry/land-enterprises.ts`, name the arguments in each description (`kind: conservation_easement|hunting_lease`, `fieldId`, `enrollmentId`, `dutyCode`), and/or add a protected-identifier set consulted by `mutationToolArgKeys`. Add `REQUIRED_TOOL_ARGS` entries: `enroll_land_enterprise: [['fieldId','field_id'],['kind'],['acres']]`, `terminate_land_enterprise: [['enrollmentId','enrollment_id']]`, `honour_land_enterprise_duty: [['enrollmentId','enrollment_id'],['dutyCode','duty_code']]`.

## H2. Three of the four land tools never reach the text prompt's tool list

**Where:** `src/farmbench/providers/prompt.ts#visibleToolNames` (321-371), `#MAX_PROMPT_TOOL_NAMES` (217), `#EXPANSION_TOOL_NAMES` (236-268); `src/farmbench/engine/profit-opportunities.ts` (795-799).

**What happens:** Fixed-seed probe (seed `1`): 511 tools are available in the morning and the prompt lists at most 200; the land tools sit at registry indices 500-503. A probe of the real `buildDayPrompt` output shows `enroll_land_enterprise` survives (it is a `visibleProfitOpportunities` tool), while `terminate_land_enterprise`, `honour_land_enterprise_duty` and `get_land_enterprise_status` are cut. After enrollment only `honour_land_enterprise_duty` joins. `get_profit_levers` (the discovery read that lists the lever) is also absent. `EXPANSION_TOOL_NAMES` contains none of them, and at Night the status tool is 218 of 222.

**Fix:** Add the four names to `EXPANSION_TOOL_NAMES`, and call `landEnterpriseOpportunityRelevance` from `opportunityRelevance` so the lever is ranked before enrollment too. Optionally attach `enablingTool` to the empty land-enterprise observation card.

## H3. Near-full easement pays ~the full band with no cropping removal

**Where:** `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (276-292); `src/farmbench/tools/registry-work-order-planting.ts#createPlantingWorkOrder` (678-688).

**What happens:** `enterpriseUse` is stamped only when `croppingAcresForLandEnterprise(...) <= 0`. Fixed-seed probe: 39.99 of 40 acres → `OK`, 259,935 cents paid, `enrolledAcres 39.99`, `enterpriseUse` absent; a following `plant_field` passed the enterprise gate and failed later on seed units. The description promises the easement "removes cropping".

**Fix:** Set `enterpriseUse` for any restricting enrollment with `enrolledAcres > 0`, or enforce the croppable remainder at order time (H4). Round enrollment acres down (or compare with tolerance) so 2-decimal rounding cannot create a 0.01-acre escape.

## H4. The croppable-acre gate is dead in production

**Where:** `src/farmbench/engine/zone-fanout.ts#rejectOversizedCroppingOrder` (33-54), `#planPlantFanout` (192-215), `#planHarvestFanout` (269-294); `src/farmbench/tools/registry-work-order-planting.ts#createZonedPlantingWorkOrder` (1946-1959); `src/farmbench/tools/registry-work-order-harvest.ts` (700-705); `src/farmbench/engine/agronomy.ts#croppingFractionForField` (1233-1241).

**What happens:** `croppingAcresField` is never supplied by a live caller (grep: zone-fanout internals and tests only). `croppingFractionForField` has no production caller. So partial easements never reduce plantable/harvestable acres, and harvest is not gated by `enterpriseUse` at all.

**Fix:** Pass `croppingAcresField: field` at both call sites, scale or refuse oversized zoned orders, gate harvest on the same acre math, and add a test that a 39.99-acre easement refuses a 40-acre plant.

## M5. Breach + termination claws back 40% while history records 20%

**Where:** `src/farmbench/engine/land-enterprises.ts#advanceLandEnterpriseNight` (566-571), `#terminateLandEnterprise` (392-402), `#LandEnterpriseCycle`; `src/farmbench/engine/state/invariants-extra.ts#assertLandEnterpriseState` (1888-1958).

**What happens:** Fixed-seed probe: breach −52,000c, then termination −52,000c more (104,000c total on a 260,000c payment). The termination preview reports only −52,000 and the cycle records `clawedBackCents: 52,000`.

**Fix:** Track the clawed-back total on the enrollment/cycle and net it in the termination preview and posting; or end the enrollment when a duty breaches. Extend the invariant to reconcile total clawbacks with posted `land-enterprise` ledger entries.

## M6. Breach alert names a guaranteed dead end

**Where:** `src/farmbench/engine/observe-alerts.ts` (4481): `LAND_ENTERPRISE_BREACH: 'enroll_land_enterprise'`.

**What happens:** After a breach the enrollment is still active, so `enroll_land_enterprise` returns `PRECONDITION_FAILED`. The only remedy is termination or status.

**Fix:** Map to `terminate_land_enterprise` (or `get_land_enterprise_status`).

## M7. Exclusivity is one-directional

**Where:** `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (checks only `enterpriseUse`); `src/farmbench/engine/diversified-enterprises.ts#convertFieldToEnergy` (683-704, checks only `energyUse`); `src/farmbench/engine/perennial-blocks.ts#establishBlock` (426-430); `src/farmbench/engine/housing.ts#validatePastureAssignment` (572-604).

**What happens:** An easement can be enrolled on a field already used for energy, pasture, a pond, a perennial block or a standing crop, and energy can be converted after the easement. Each other enterprise checks some flags but not `enterpriseUse` in both directions, so ordering decides whether the conflict is caught.

**Fix:** Put one shared `fieldEnterpriseConflict(field)` predicate in a leaf module and call it from every enterprise writer (enroll, energy, pond, perennial, pasture, protected structure); return the enabling tool for the occupying enterprise.

## M8. CRP and easement can pay for the same acres

**Where:** `src/farmbench/tools/registry/leases.ts#enroll_crp` (2121) writes `crp:<parcelId>`; `src/farmbench/engine/finance/transfers-night.ts#crpRentalNight` (349) pays CRP rent into `gov_payments`; `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` never reads `programsState`.

**What happens:** A parcel can be CRP-enrolled and its field easement-enrolled, collecting both. (The opening farm has no held `program_eligible` parcel, so this is a code-path finding rather than a runtime one.)

**Fix:** Refuse easement enrollment when `programsState.applications` contains `crp:<parcelId>` for the field's parcel, and refuse CRP when a land enterprise is active on that parcel.

## M9. Enroll-then-terminate nets 80% of the payment

**Where:** `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise`/`#terminateLandEnterprise`; cycle guard at 218-229.

**What happens:** Fixed-seed probe: enrolling and terminating a 40-acre easement on day 1 nets 208,000 cents (80% of 260,000) for two calls, with no service performed. The cycle guard only blocks doing it twice on the same field-year.

**Fix:** Decide the intended economics: either the clawback should be ≥100% (or the payment a receivable released over the season), or the docs should state that early exit keeps 80%. At minimum, require the duty to be honoured or the season to have elapsed before a termination is "clean".

## M10. Duties are free acknowledgements

**Where:** `src/farmbench/engine/land-enterprises.ts#honourLandEnterpriseDuty` (477-540).

**What happens:** Honouring posts no cash, books no hours, creates no work order and has no safety or stewardship effect. The hunting-lease "safety" duty cannot produce an injury or wildlife outcome, and the easement "stewardship" duty cannot change soil, cover or erosion.

**Fix:** Bind each duty to a real work order or mini-event (crew hours, safety inspection, cover-crop or fence check) and let it feed the existing safety/wildlife/soil systems; otherwise rename it to a paperwork deadline.

## M11. No tenure or landlord-consent gate

**Where:** `src/farmbench/engine/land-enterprises.ts#enrollLandEnterprise` (no parcel/lease read); compare `src/farmbench/tools/registry/leases.ts#enroll_crp`.

**What happens:** Fixed-seed probe: the only opening field is on the leased parcel `home_place_40` and was easement-enrolled, paying the tenant with no landlord consent. In the probe, a full enrollment on the farm's only field also blocks all planting for the year.

**Fix:** Require an owned parcel or an active lease with recorded landlord consent (reuse the CRP rules), and disclose the planting lock in the enrollment response.

## M12. Advertised rate/fee keys are silently ignored

**Where:** `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries`; `src/farmbench/tools/input-schema-fallbacks.json` (`enroll_land_enterprise`, `terminate_land_enterprise`).

**What happens:** `benchmarkRevenueCentsPerAcre`, `feeCentsPerUnit`, `cancelFeeCents`, `bonusSharePct`, etc. are advertised; the handlers never read them and the results carry no `ignoredArgs`. Fixed-seed probe: forged rates changed nothing (which is correct for settlement, but the caller is never told).

**Fix:** Echo unused advertised keys in `ignoredArgs` (the dispatcher already supports it) or remove them from the fallback vocabulary for these tools.

## M13. Duty deadlines are absent from the payable wall

**Where:** `src/farmbench/engine/finance/obligations-night.ts#upcomingObligationItems` (no land-enterprise branch); `src/farmbench/engine/land-enterprises.ts#advanceLandEnterpriseNight` posts the clawback instead.

**What happens:** `get_upcoming_obligations` and the observation cash-flow slice never show the easement/hunting duty or its potential clawback, so the only warning is the medium-severity alert.

**Fix:** Add active land-enterprise duties as payable-wall items (amount = preview clawback, due day, enabling tool `honour_land_enterprise_duty`).

## L14. `paymentDueDay` is dead metadata and there is no recurrence

**Where:** `src/farmbench/engine/land-enterprises.ts#LAND_ENTERPRISES` (67, 76), `#publishedLandEnterpriseBands` (90-101), `#LandEnrollment.paymentDueDay`.

**What happens:** The payment is booked at enrollment (`paymentAuthority: 'enrollment'`); `paymentDueDay` is only displayed. The enrollment expires with the crop year and there is no renewal or reminder.

**Fix:** Either settle a recurring payment on `paymentDueDay` with a renewal decision, or drop the field and the "annual" framing.

## L15. `cycles` is unbounded and natural expiry is unrecorded

**Where:** `src/farmbench/engine/land-enterprises.ts#LandEnterpriseState` (151-154), `#sweepExpiredLandEnterprises` (334-371).

**What happens:** Every termination appends a cycle with no cap or pruning; a natural expiry appends nothing. Over multi-year runs the array grows without bound, while the enrollment list is capped at 12.

**Fix:** Cap/prune `cycles` (e.g. newest 24) and append a cycle or a notice on natural expiry.

## L16. Refusals carry no enabling tool

**Where:** `src/farmbench/tools/registry/land-enterprises.ts#landEnterpriseToolEntries` (60, 90, 119); baseline `scripts/enabling-tools-baseline.json` (`land-enterprises.ts#<dynamic>: 3`).

**What happens:** `PRECONDITION_FAILED`, `DUTY_OVERDUE`, `ALREADY_RESOLVED` and `UNKNOWN_DUTY` return without a next-tool hint.

**Fix:** Add `enablingTool` per refusal as described in stage 4.

## L17. Persona lens control arm calls `acres: 0`

**Where:** `src/farmbench/runner/lifecycle-drivers-environmental.ts` (1690-1707).

**What happens:** Fixed-seed probe (seed `3`): the careful arm gets `enroll_land_enterprise OK`; the control arm gets `VALIDATION_ERROR` because `acres: 0` is rejected. The control should be a no-op, not an invalid call.

**Fix:** Skip the step for the control arm (or use a valid no-op such as not calling the tool).

## L18. Desk view drops `cycles`

**Where:** `src/_elysia/app/src/sessions/observation.ts#landEnterpriseDeskView` (2057-2185).

**Fix:** Project `cycles` (bounded) into the desk view.

## L19. No committed fixed-seed full-year evidence for this lens

**Where:** `docs/reference/scripted-year-baseline.json` (scripted driver never enrolls); `src/farmbench/runner/lifecycle-drivers-environmental.ts#V6_PERSONA_LENSES` (one day, not committed).

**Fix:** Extend the scripted driver or commit a land-enterprise persona attempt so the loop has a replayable 365-day artifact; until then, treat every full-year claim here as code-path evidence only.

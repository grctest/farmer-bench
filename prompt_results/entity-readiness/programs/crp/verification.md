# Verification record: CRP (`crp`)

## What was checked and how

- **Method:** source-first static audit of the current tree only. Read the permitted design docs (`lat.md/*.md` non-test/non-cache, `README.md`, `CHANGELOG.md`), then re-derived reality from `TOOL_REGISTRY` → provider schemas/`availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night composer → observation → ledger/scoring → invariants. Searched for callers of every named helper (including "orphan" checks).
- **Not done:** no `bun test`, full check chain, CI, live model provider, or fixed-seed dispatcher probe. **Runtime behavior was not re-probed** (operator forbids tests and probes to save compute); no claim is labelled `runtime-probed`.
- **Evidence frame recorded, not executed:** seed `1`, `standard` ruleset, default opening scenario, 365-day horizon.
- **Claim labels:** **source-verified** for all current statements; **historical** for prior-report text and prompt caveats; **committed-artifact** where a checked-in artifact is cited as dated evidence (only catalog JSON / API manifest / input-schema artifact references). No runtime success asserted.
- **No modifications:** no source, test, catalog, config or `lat.md/` file was changed; only the eleven markdown files in this report folder were written.

## Source files inspected (current source)

| Area | Symbols / locations | What was verified |
|---|---|---|
| Eligibility / helpers | `engine/programs.ts#crpCatalogParcelEligible:300-304`, `#crpEnrollmentGateCode:722-752`, `#crpEnrollmentEffects:755-785`, `#crpConservationConflict:265-284`, `#fsaEligibility:350-382`, `#programStackingConflict:78-105`, `#crpPaidKey/#crpPaidForYear:246-258` | Gate codes/effects are live helpers but the gate input is never built in production; AGI/payment-limit gates are ARC/PLC-only |
| Enrollment tools | `tools/registry/leases.ts#enroll_crp:2118-2259`, `#unenroll_crp:2260-2303`, `CRP_PAYMENT_CENTS_PER_ACRE:85-86` | Marker/restriction mutation, rejection paths, duplicate/conflict guards, signup-gate absence, dead rate constant, `leaseId` schema gap |
| Acreage / deadlines | `tools/registry/finance.ts#file_acreage_report:1931-2064`; `programs.ts#FSA_ACREAGE_REPORT_DEADLINE_DAY:125`, `#FSA_ACREAGE_SPOT_TOLERANCE_PCT:923`, `#acreageSpotCheck:1748-1796`, `#filedAcreageFor:1101-1118` | Day-137 gate live and non-destructive; scope and tolerance not applied to CRP |
| Payment authority | `engine/calibrated-finance.ts#CALIBRATED_PROGRAMS.crp:356-364`, `#crpRentalCentsPerAcre:385-390`, `#crpPaymentDay:395-399`, `#crpAnnualPaymentCents:416-422`, `#crpContractYears:402-408`, `#FSA_CALIBRATED_RULES:286-295`; `engine/programs.ts#postFsaArcPlc:1515-1530`; `engine/finance/lending-night.ts:129` | Calibrated rate/day/term published; `postFsaArcPlc` filters `arc_plc:` only |
| Night posting | `engine/finance/transfers-night.ts#crpPaymentDay:328-330`, `#crpCoverCashCropBreached:338-346`, `#crpRentalNight:349-473`; `engine/finance-system.ts:177`; `engine/systems.ts:205` | Composer wiring, once marker, cross-parcel cap, balanced ledger, breach fine/clawback, harvested-stand blind spot |
| Planting / compliance | `tools/registry-work-order-planting.ts:897-909`; `engine/compliance.ts:800,828`; `engine/finance/compliance-night.ts#inspectionLotteryNight:13-72`; `engine/crop-completion-harvest.ts:453`; `engine/crop-zones.ts:1476` | `crp_planting` recorded but only probabilistically fined; harvest clears stand → breach blind spot |
| Observation / alerts | `tools/registry/observe.ts#get_programs:1301-1413`; `engine/observe-alerts.ts:1014-1016,4480`; `engine/observe-views.ts:1695-1705`; `tools/registry/programs.ts#apply_grant:520-543` | Enrolled-state terms published; pre-enrollment CRP and typed once-guard absent; stale hints |
| Registry / schema / dispatch | `tools/registry.ts#TOOL_REGISTRY` uniqueness (`~908-917`), `#providerVisibleTools:968`, `#availableToolsForState:1054-1088`, `#exportToolSchemas:1157-1204`, `#fallbackInputSchema:435-465`, `#mutationToolArgKeys:392-413`; `tools/input-schema-fallbacks.json` (`enroll_crp`); `tools/registry-types.ts#normalizeToolArgKeys`; `tools/tool-codes.ts` | Single registration, no placeholder/availability gate, `leaseId` absent from provider schema, relevant codes registered |
| Persistence / invariants | `engine/state/invariants.ts:153`; `engine/state/invariants-extra.ts#assertProgramsState:1970-2020`; `engine/tick.ts:117`; `runner/dispatcher.ts:1620` | `applications`/`funds` validated each tick and dispatch; year-scoped `crp_paid:<year>` survives |
| Opening / parcel path | `engine/scenario.ts:576-584`; `catalog/data/parcels.json:52-60`; `catalog/data/land-auctions/auctions.json:17-26`; `tools/registry/land-auctions.ts:614-664` | No eligible parcel at opening; `crp_ready_strip_35` acquired only via days 120–135 auction; owned tenure appended |
| Design docs | `lat.md/information-programs.md:29-42,73-79`, `lat.md/compliance-trade.md:129-137`, `lat.md/land-water.md`, `lat.md/finance-night.md:33-39`, `lat.md/scoring.md:9-14,97-103`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tools.md`, `README.md`, `CHANGELOG.md` | Intent vs. current source; CRP loop described as live, advisory boundary, metadata-only term |

## Re-verification of the prompt's five caveats

| Caveat | Current source result | Label |
|---|---|---|
| Provisional rate | Live rate is calibrated (`crpAnnualPaymentCents`, 26,750c/ac); dead `CRP_PAYMENT_CENTS_PER_ACRE = 15000` remains — CRP-07 (Low) | source-verified |
| Acreage/deadline gates | Day-137 tool gate live; `enroll_crp` gate not crop/parcel-scoped; signup window dead — CRP-02/CRP-03 (Medium) | source-verified |
| Unknown-parcel eligibility | Rejected non-destructively inline; declared helper orphaned — CRP-07 (Low) | source-verified |
| Once-guard readout | Guard is sound (`crp_paid:<year>` + ledger once key); no typed readout — CRP-06 (Low) | source-verified |
| (fifth) 10–15 year commitment | Published metadata only, no persisted term/expiry — CRP-04 (Medium) | source-verified |

## Limits

- No 365-day run proves terminal-state reachability or a second-season replay; stage 8 stays **Not verifiable**.
- Economic figures are arithmetic on published catalog/calibrated constants, **not** a run result; generic band profitability does not establish CRP entity profitability.
- Committed artifacts (catalog JSON, `api-manifest.json`, `input-schema-fallbacks.json`) are dated evidence of their own contents; they do not prove today's dispatcher path succeeds.
- Source-derived arithmetic can prove an impossibility (e.g. a cash crop harvested before the sweep evades the current breach predicate), but it cannot prove that a dispatcher call succeeds; no such claim is made.

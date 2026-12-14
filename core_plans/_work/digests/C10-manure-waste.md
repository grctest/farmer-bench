# Digest C10 - manure-waste
Scope: 6 audits (entity-readiness/manure). Severity totals: C0 H5 M12 L15 I0.
Audits digested: compost-windrow, lagoon, management-plan, pit, stockpile, waste-duty

## Clusters
### K1. `manage_manure` provider schema drops required handler arguments (High; 4 findings across 4 audits)
- Root cause: The registry entry has no `inputSchema`, so `fallbackInputSchema` keeps only keys whose words appear in the tool description; `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg` and `fieldId` are dropped, and a native caller cannot express register, haul/sell, pile or apply.
- Modules/files: `src/farmbench/tools/registry/manure-storage.ts:85-90`; `src/farmbench/tools/input-schema-fallbacks.ts`; `src/farmbench/tools/registry.ts#fallbackInputSchema` (390-420), `#mutationToolArgKeys` (347-368).
- Representative findings: `entity-readiness/manure/compost-windrow#MNP-CMP-01` - schema omits required handler arguments; `entity-readiness/manure/lagoon#MNP-LAG-01` - same; `entity-readiness/manure/pit#MNP-PIT-01` - same; `entity-readiness/manure/stockpile#MNP-STK-01` - same.
- Fix sketch: hand-written closed `inputSchema` on the `manage_manure` entry covering action-specific args (like `convert_field_to_energy`), or name every argument in the description and add `manage_manure` to `REQUIRED_TOOL_ARGS` with per-action alternatives.
- Acceptance: exported schema contains `kind`, `capacityKg`, `kg`, `distanceKm`, `feedstockKg`, `windrowId`, `fieldId`/`field_id` and a register + haul + pile + apply sequence works from declared args; unknown keys stay `VALIDATION_ERROR` and `ignoredArgPolicyReport()` stays clean.
- Priority: P0 - the only manure-storage tool cannot express its primary actions through the advertised contract.

### K2. Pollution-rider cap is never consumed (High; 1 finding across 1 audit)
- Root cause: Rider state persists only `{active, capCents}`; every liability computation subtracts the full cap again with `alreadyPostedCents: 0`, so one premium buys unbounded total cover across spills and crop years.
- Modules/files: `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents` (902-916), `#pollutionRiderFor` (936-947), `#activatePollutionRider` (919-933); Night spill loop (519-585); `src/farmbench/tools/registry/operations.ts:857+`.
- Representative findings: `entity-readiness/manure/waste-duty#WD-01` - Pollution-rider cap is never consumed.
- Fix sketch: persist `remainingCapCents`/`consumedCents` on the rider, decrement by the amount actually absorbed in the Night accrual, pass the consumed amount through `alreadyPostedCents`, stop absorbing at zero and re-quote/renew through a priced path.
- Acceptance: two 60,000c spills with a 100,000c rider absorb 60,000 then 40,000 and the second posts 20,000c; with no rider each spill posts its full capped liability as today.
- Priority: P0 - money-invariant break; a single premium can erase an unbounded total of penalties.

### K3. Overflow is fined once per episode and carries no liability or enabling tool (Medium/Low; 7 findings across 4 audits)
- Root cause: `manureOverflowMarks` suppresses repeat fines while a facility stays full (the mark clears only below 90% fill), and clamped overflow mass is destroyed with a flat fine but no pollution liability, violation record or `enablingTool` on the notice.
- Modules/files: `src/farmbench/engine/manure-storage.ts:571-624` (fine 592-598, mark clear 617-622, clamp 577-616); `src/farmbench/engine/waste-system.ts#pollutionLiabilityCents`.
- Representative findings: `entity-readiness/manure/lagoon#MNP-LAG-02` - overflow fined once per episode; `entity-readiness/manure/pit#MNP-PIT-02` - same; `entity-readiness/manure/stockpile#MNP-STK-02` - same; `entity-readiness/manure/compost-windrow#MNP-CMP-03` - host-facility overflow under-priced.
- Fix sketch: charge per Night over capacity (or per kg) with the mark kept only for notice de-duplication; post a per-kg liability via `pollutionLiabilityCents`, record a violation and add `enablingTool: 'manage_manure'`.
- Acceptance: 30 overflow Nights post 30 fines (or a per-kg total) plus liability and violation; hauling below freeboard clears the mark with no same-Night double fine; no overflow posts nothing.
- Priority: P1 - sustained overflow is economically exploitable and the environmental loss is under-priced.

### K4. Turn labour is deferred and double-counted (Medium; 4 findings across 4 audits)
- Root cause: `turnCompost` records 1.5 h per turn with `costCents: 0`; the cure Night then charges cash for turns + cure, while the tool also charged the same turn hours against owner-hour capacity. An uncured windrow is never charged for its turns.
- Modules/files: `src/farmbench/engine/manure-storage.ts#turnCompost` (935-981, 976-978), cure labour (645-675); `src/farmbench/tools/registry/manure-storage.ts:37-78`, 242-256.
- Representative findings: `entity-readiness/manure/compost-windrow#MNP-CMP-02`; `entity-readiness/manure/lagoon#MNP-LAG-03`; `entity-readiness/manure/pit#MNP-PIT-03`; `entity-readiness/manure/stockpile#MNP-STK-03`.
- Fix sketch: settle turn labour at turn time (cash or explicit accrual) and exclude it from the cure charge (or drop the owner-hour charge for the same hours); return `labourCostCents` honestly from `turnCompost`.
- Acceptance: a 3-turn + cure windrow totals exactly `(3 x 1.5 + 2) x rate` once across the ledger and the wellbeing counter; an uncured windrow still charges its 3 turn hours once with no cure posting.
- Priority: P1 - wrong cost reporting and the same hour counted in two resources.

### K5. `apply_manure` land return has no spreader, capacity, labour or cost gate (Medium; 2 findings across 2 audits)
- Root cause: Manure moves from storage to field instantly and for free; there is no machine binding, hours, labour or cash, so the brief's "insufficient spreader capacity" failure cannot occur while the storage side is fully constrained.
- Modules/files: `src/farmbench/tools/registry/manure.ts:840-852` (entry admits at 849); `applyManure`; `haulLoadGate`; `createOperationWorkOrder`.
- Representative findings: `entity-readiness/manure/management-plan#MMP-01`; `entity-readiness/manure/waste-duty#WD-03`.
- Fix sketch: require a capable spreader and book machine hours plus a per-load cost (or an operation work order), reuse haul-load capacity, and refuse with `NO_CAPABLE_EQUIPMENT` plus `enablingTool: buy_machine` when none is free.
- Acceptance: no spreader returns a specific refusal and leaves field and storage unchanged; with a spreader, hours and cost post once; nutrient math and setback/winter gates are unchanged for identical inputs.
- Priority: P1 - closes the unconstrained side of the manure loop.

### K6. Night liability postings bypass the shared cash-floor settlement (Medium/Low; 2 findings across 2 audits)
- Root cause: The waste Night loop posts fines directly to `fines`/`cash` with no payable fallback, and the automatic compost cure debits labour/credits cash without a cash check; both can drive cash negative, while the automation inspection books the same class of liability through `payOrAccrue`.
- Modules/files: `src/farmbench/engine/waste-system.ts:533-555`, 602-619; `src/farmbench/engine/automation.ts#payOrAccrue` (455-472); `src/farmbench/engine/manure-storage.ts:652-667`; `src/farmbench/engine/finance/obligations-night.ts#postUncoveredObligation`.
- Representative findings: `entity-readiness/manure/waste-duty#WD-04` - One waste liability, two settlement authorities; `entity-readiness/manure/compost-windrow#MNP-CMP-04` - Cure labour posts without a cash check.
- Fix sketch: route every waste fine and the cure charge through one shared settlement helper (`payOrAccrue` or `postUncoveredObligation`) so cash floors at zero and the remainder becomes a payable exactly once.
- Acceptance: zero cash + 50,000c penalty posts 0 cash and a 50,000c payable (cash never negative); with cash the penalty debits cash in full; a no-cash cure records a payable instead of an overdraft.
- Priority: P1 - automatic Night actions can breach the cash invariant.

### K7. Dead-stock deadline hardcodes the 48 h midpoint severity (Medium; 1 finding across 1 audit)
- Root cause: The Night waste inspection calls `deadStockDeadlineHours(0.5)` instead of deriving per-herd severity from health and disease, so it disagrees with the husbandry authority's 24-72 h window.
- Modules/files: `src/farmbench/engine/waste-system.ts:662`, `#deadStockConditionSeverity` (341-356); `src/farmbench/engine/livestock-husbandry.ts:1502`, 1581.
- Representative findings: `entity-readiness/manure/waste-duty#WD-02` - Dead-stock severity is hardcoded in the Night inspection.
- Fix sketch: compute `deadStockConditionSeverity({healthPct, diseaseSeverity})` per herd inside the `deadStockOverdue` loop and compare against `deadStockDeadlineHours(severity)`.
- Acceptance: a herd at 20% health gets the 72 h window in both the waste check and the husbandry status; a healthy herd keeps the 24 h window.
- Priority: P2 - correctness disagreement with limited blast radius.

### K8. MMP late penalty is priced from stale filed capacity (Medium; 1 finding across 1 audit)
- Root cause: `sweepMmpDeadlines` reads `plan.filings[last].animalUnitCapacity`, while current effective AU is derived from live facilities and herds; a farm that grows after filing underpays and one that shrinks overpays.
- Modules/files: `src/farmbench/engine/compliance.ts#sweepMmpDeadlines` (647-660); `manureManagementStatus`; MMP plan state.
- Representative findings: `entity-readiness/manure/management-plan#MMP-02` - Late penalty is priced from stale filed capacity.
- Fix sketch: persist the effective AU on the plan each Night (cheap state-derived field) or pass the catalog-derived status into the sweep; keep the filing record as historical evidence.
- Acceptance: after head is added the next late penalty reflects the higher AU; with no change since filing the penalty equals today's amount.
- Priority: P2 - wrong penalty magnitude, no invariant break.

### K9. Prompt premises conflate storage-kind, waste-duty and profile tables (Low; 4 findings across 4 audits)
- Root cause: The prompts assume `pit`/`lagoon`/`stockpile`/`compost windrow` are keys in three tables, but `MANURE_STORAGE_KINDS` is per storage kind, `WASTE_DUTY_REGULATIONS` is keyed by waste duty and `MANURE_PROFILE_BANDS` by species/profile; compost windrow is not a storage kind at all.
- Modules/files: `src/farmbench/engine/manure-storage.ts:89-93`; `src/farmbench/engine/waste-system.ts#WASTE_DUTY_REGULATIONS` (787-839); `src/farmbench/engine/manure-application.ts#MANURE_PROFILE_BANDS`; `CompostWindrowRecord`, `MAX_COMPOST_WINDROWS`.
- Representative findings: `entity-readiness/manure/compost-windrow#MNP-CMP-05`; `entity-readiness/manure/lagoon#MNP-LAG-05`; `entity-readiness/manure/pit#MNP-PIT-05`; `entity-readiness/manure/stockpile#MNP-STK-05`.
- Fix sketch: no source change; correct the audit/documentation premises and optionally add key-domain tests.
- Acceptance: a test documents each table's key domain (and that windrows are not a storage kind); a test fails if a storage kind is added to the wrong table.
- Priority: P2 - documentation only, but prevents future mis-audits.

### K10. Agent-facing waste documentation is stale or provisional (Low; 2 findings across 1 audit)
- Root cause: `record_spill`'s description still says thresholds and penalties are unconfigured although the Night pass enforces them, and `WASTE_DUTY_REGULATIONS` maps duties to hand-written strings rather than catalog regulation records.
- Modules/files: `src/farmbench/tools/registry/operations.ts:252`; `src/farmbench/engine/waste-system.ts:252-263`, 519-585, `#WASTE_DUTY_REGULATIONS` (787-839, comment 780-786).
- Representative findings: `entity-readiness/manure/waste-duty#WD-05` - `record_spill` description is stale; `entity-readiness/manure/waste-duty#WD-06` - Regulation references are provisional strings.
- Fix sketch: rewrite the description with the 1-unit report threshold, 24 h containment window, 500c/unit base penalty, per-tick cap and `contain_spill`/`file_report`; add a regulations catalog table referenced by id, keeping strings as fallback.
- Acceptance: the description names the live threshold and penalty; a duty resolves to a catalog regulation id with a citation; unknown duty still throws `RangeError`.
- Priority: P2 - agent-facing accuracy and traceability.

### K11. Exact-500 AU boundary disagrees with the published wording (Low; 1 finding across 1 audit)
- Root cause: `mmpApplicable` uses `>` while the tool text speaks of "at or above", so exactly 500 AU is `safo_exempt` but described as regulated.
- Modules/files: `src/farmbench/engine/manure-management.ts#mmpApplicable` (152-154), `MMP_ANIMAL_UNIT_THRESHOLD`; `src/farmbench/tools/registry/manure.ts:753-755`.
- Representative findings: `entity-readiness/manure/management-plan#MMP-03` - Exact-500 AU boundary disagrees with the published wording.
- Fix sketch: pick the statutory reading (CFO is over 500 AU, so strict `>` may be right) and fix the text, or switch to `>=`; add boundary tests at 499.99/500/500.01.
- Acceptance: status and text agree at exactly 500; 500.01 AU is required and 499.99 is exempt.
- Priority: P2 - boundary ambiguity; needs an owner decision on the statutory reading.

### K12. NAV subtracts paid MMP filing fees as a liability (Low; 1 finding across 1 audit)
- Root cause: The filing fee is expensed at filing and then counted again as a five-year compliance liability, understating NAV and making the record-retention window look like unpaid debt.
- Modules/files: `src/farmbench/engine/scoring-nav-helpers.ts#complianceLiabilityNavValueCents` (81-90); `src/farmbench/engine/scoring.ts#computeNav` (867-869, 1001-1003); `src/farmbench/tools/registry/compliance.ts:209-216`.
- Representative findings: `entity-readiness/manure/management-plan#MMP-04` - NAV subtracts paid filing fees as a liability.
- Fix sketch: return zero for filings whose fee is already paid, or model retention as an operating cost; if a provision is intended, give it a separate non-overlapping amount.
- Acceptance: filing an MMP leaves NAV unchanged except for the already-expensed fee; unpaid `annualFeeDueCents` arrears remain visible until paid.
- Priority: P2 - small NAV misstatement.

### K13. Manure and waste economics are not evidenced (Low; 2 findings across 2 audits; needs-runtime)
- Root cause: Provisional duty, fee, penalty and nutrient values have no fixed-seed season behind them, so whether the MMP or waste compliance pays for itself cannot be shown from source.
- Modules/files: `src/farmbench/engine/manure-management.ts`; `src/farmbench/engine/manure-storage.ts`; `src/farmbench/engine/waste-system.ts` (`DUTY_COST_CENTS`, penalty constants 109-121).
- Representative findings: `entity-readiness/manure/management-plan#MMP-05`; `entity-readiness/manure/waste-duty#WD-07`.
- Fix sketch: run a fixed-seed 365-day season (seed 42, `realism_v1`) with manure application, recording fees, fines, rider premium, nutrient value returned and NAV; repeat one season.
- Acceptance: the season reconciles and nutrient value exceeds fees (or cost is attributable); a high-overflow/high-spill seed shows a higher net cost without a harness fault.
- Priority: P2 - evidence gap explicitly marked needs-runtime, not a proven defect.

## Cross-cutting root causes
- Description-based narrowing in `fallbackInputSchema` affects every schema-less mutation tool, not only `manage_manure` (K1).
- One shared overflow path (`manure-storage.ts:571-624`) serves pit, lagoon, stockpile and compost host facilities, so K3 is one engine defect seen in four reports.
- Shared turn/cure labour settlement in `manure-storage.ts` drives K4 across all four storage audits.
- Direct ledger postings in Night code bypass the shared settlement helpers (K6; also the waste fine path).
- Provisional economic constants without fixed-seed evidence span both MMP and waste duty (K13).
- Audit prompt premises assume table layouts that do not exist (K9).

## Backlog overlap hints
- Manure storage constants - likely overlaps CORE_BACKLOG modules: B605, B609 (capacity, overflow fine, per-kg pricing, compost shares).
- Pollution rider/liability - likely overlaps CORE_BACKLOG modules: B625 (premium and liability are server-side pricing).
- Compost calibration - likely overlaps CORE_BACKLOG modules: B1078 (finished-compost share, turn count, cure days, waste-duty amounts).
- Spreader capability - likely overlaps CORE_BACKLOG modules: B528 (spreader capability and hopper capacity owned by the machinery seam).
- MMP compliance - likely overlaps CORE_BACKLOG modules: B607, B610, B615 (thresholds, fees, penalty percentage, Night posting).
- Waste system - likely overlaps CORE_BACKLOG modules: B1026 (disposal deadlines, compliance penalties, method costs).

## Context notes
- All six audits are source-derived; no runtime probe was performed. management-plan and waste-duty state "Runtime was not re-probed" and propose seed 42 / `realism_v1` / 365 days for future evidence.
- Richest audits: pit and waste-duty (most file:line detail); lagoon, stockpile and compost-windrow repeat the same storage-kind findings with less detail.
- Stale claims re-derived as resolved (not open): Night path not live, facility condition does not decay, no field read of fill/days-to-full, construction-review notice not actionable, setback/winter gates not live. Do not re-plan these.
- MNP-CMP-02 is partially resolved: cure labour is charged and owner hours are gated, but the turn charge remains deferred and double-counted.
- MMP-05 and WD-07 are needs-runtime for the economic claim; their provenance findings are source-verified only.
- `findings_index.jsonl` also carries four `Unspecified` rows (S6) for compost-windrow, lagoon, pit and stockpile; these are the "Re-derived as resolved" table markers, not findings, so they are excluded from the I count.
- Owner decisions needed: the statutory 500 AU reading (K11), whether turn labour is settled at turn time or the owner-hour charge is dropped (K4), and whether a rider renews through a priced path (K2).

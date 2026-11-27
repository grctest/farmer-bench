# Stage 6 — Quality of service and enabling-tool gates

Stage 6 asks whether hiring a combine preserves header/crop compatibility, combine settings, moisture and grade checks inside `applyCropWorkOrderCompletion`, and whether the observation names the next enabling tool when a stand is not mature. Verdict: **partially functional** — the settlement math is live and not caller-label-driven on the immediate path, but a non-mature hire is silently charged without a refusal or enabling tool, and an owned machine is worn/fuelled for a contractor job (CCH-04, CCH-10). No runtime probe was run.

## Gate assessment

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `hire_contractor` schema accepts no quality labels; quality derived in engine |
| Reachable | Pass | Mature field stand required for real effect |
| Executed | Pass | Immediate mature hire calls `applyCropWorkOrderCompletion` |
| Effective | Partial | Grade/quantity from state; contractor uses default header/settings since `machineId='CONTRACTOR'` |
| Observable + recoverable | Fail | Non-mature path has no enabling-tool notice (CCH-04) |
| Settled + durable | Pass | Graded lot, harvest log and ledger survive ticks |
| Repeatable + economical | Partial | Owned machine double-charge distorts cost (CCH-10) |

## Evidence matrix

| # | Material claim | Exact source symbol / line | Evidence class | Result |
|---|---|---|---|---|
| E1 | Maturity gate throws for non-mature stand | `crop-completion.ts:788-792` | source-verified | pass |
| E2 | Combine settings loss applied | `crop-completion.ts:995-999` (`combineLossFromSettings`) | source-verified | pass |
| E3 | Header mismatch applied through effect data | `crop-completion.ts:1152-1163` (`headerMismatch: effectHeaderMismatch(effectData)`) | source-verified | pass (defaults for contractor) |
| E4 | Moisture-coupled loss and grade from stand/weather | `crop-completion.ts:831-845`, `:1148-1152` (`harvestGrade`, `moistureCoupledHarvestLossPct`) | source-verified | pass |
| E5 | Caller cannot declare a perfect harvest | `machinery.ts:1246-1269` (no quality fields in synthetic order; `field.cropStand.cropId` from state) | source-verified | pass |
| E6 | Non-mature immediate hire refused / enabling tool named | `machinery.ts:1239-1243` (silent skip), `:1280` (`'recorded'`) | source-verified | fail (CCH-04) |
| E7 | Owned machine wear/fuel charged on contractor job | `machinery.ts:1330-1368` | source-verified | fail (CCH-10) |
| E8 | Future-window hire enforces any maturity/quality gate | `coop-system.ts#contractorBookingFieldEffect:321-399` (no harvest branch) | source-verified | fail (CCH-01) |
| E9 | PHI / label violation recorded on harvest | `crop-completion.ts:1356-1392` (`recordViolation`) | source-verified | pass |

## Full trace

- **Public tool/action + exact schema.** `hire_contractor` with `service: 'combine_harvest'`, `fieldId`, `acres`; no schema key accepts a quality/grade label for immediate harvest (`grade` is a free-text spec field on future bookings only, `machinery.ts:1025-1032`, and is stored but never read by settlement — advisory).
- **Registration / availability predicate.** `machinery.ts:888-893`; `registry.ts#availableToolsForState:510`; dispatcher phase/external-labour gates.
- **Handler.** Immediate maturity check `machinery.ts:1239-1243`; synthetic order with `machineId/operatorId: 'CONTRACTOR'` and `effectData: { kind: 'harvest_crop', cropId: field.cropStand.cropId }` (`:1246-1269`); call at `:1271-1278`.
- **Engine mutation.** `applyCropWorkOrderCompletion` derives moisture, loss, grade, lot value and inventory from persisted stand/catalog/weather (`crop-completion.ts:799-845`, `:995-999`, `:1148-1195`, `:1348-1375`); clears `cropStand` on the field; no caller quality labels consumed.
- **Scheduler / Night caller.** No scheduler work order is created for the immediate harvest; the work order is synthesized as already `complete` (`machinery.ts:1256`). Future bookings go through Night (no effect — stage 2).
- **Persisted state + invariants.** Graded inventory lot with unique id (`crop-completion.ts:1152`, `invariants.ts#assertUniqueIds:807-809`), `harvestLog` row (`:1364-1374`), ledger postings (`:1321-1347`).
- **Observation / alert.** Non-mature immediate hire returns `effect: 'recorded'` with no `enablingTool` and no notice (`machinery.ts:1415`); no maturity hint in `buildObservation.contractor` (`observe-views.ts:2372-2384`).
- **Ledger / NAV settlement.** Graded lot enters inventory and NAV (`scoring.ts#computeNav:635-640`); `contractor_expense`/cash posted once (`machinery.ts:1317-1328`); owned-machine fuel posted separately (`:1355-1367`).
- **Exact source symbols.** `tools/registry/machinery.ts#hire_contractor`; `engine/crop-completion.ts#applyCropWorkOrderCompletion`; `engine/harvest.ts#combineLossFromSettings#headerMismatchOutcome#harvestGrade`; `engine/harvest-moisture.ts#moistureCoupledHarvestLossPct`; `engine/ledger.ts#postLedgerEntry`; `engine/observe-views.ts` contractor view.
- **Evidence class.** All source-verified. Committed-artifact intent: `lat.md/crop-operations.md:37-45`, `lat.md/crops.md:19-23`, `lat.md/tool-domains.md:25-29`. Runtime behavior **not re-probed**.

## Findings

CCH-04 (High), CCH-10 (Medium), CCH-01 (Critical, cross-stage). Fixes and regression scenarios are in `findings-and-fixes.md`.

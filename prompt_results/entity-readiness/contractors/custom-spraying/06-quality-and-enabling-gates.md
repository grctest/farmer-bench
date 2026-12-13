# Stage 6 - Quality of service and enabling-tool gates

**Claim under test:** the later `spray_field` still enforces label rates, PHI/REI, applicator certification, calibration, wind, humidity/leaf-wetness and pollinator/bee-hazard gates; a hired crew waives none of them; `ENABLING_TOOL_REQUIRED` names the exact next tool; a blocked application leaves the booking recoverable; and no caller label bypasses the chemical gate.

## Verdict: Partially functional

The booked path preserves every gate because it is the agent's own `spray_field` order. The immediate path bypasses them (`SP-01`), and a booking can be lost before the application is made (`SP-03`).

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Label/PHI/REI/plant-back/setback hard blocks | `src/farmbench/tools/registry-work-orders.ts:2033-2105` (`sprayLegalContextWithBuffer`, `checkZoneSprayBlocks`, `checkStandardSprayBlocks`) | source-verified | Pass on `spray_field` |
| Non-legal label cuts recorded | `src/farmbench/tools/registry-work-orders.ts:2087-2105` (`applySprayLabelChecks`) | source-verified | Pass |
| Certification gates | `src/farmbench/tools/registry-work-orders.ts:2027-2032` (operator certification enforced at activation); `src/farmbench/tools/registry/field-work.ts:374-375` | source-verified | Pass on `spray_field` |
| Wind/drift gate | `src/farmbench/tools/registry/field-work.ts:390-415` (`sprayDriftDecision`) | source-verified | Pass on `spray_field` |
| Pollinator/bee hazard | `src/farmbench/engine/crop-operations.ts:1065-1072`; strict path `src/farmbench/tools/registry-work-orders.ts:374-375` | source-verified | Pass on `spray_field` (standard prices it, strict blocks) |
| Hired crew waives nothing on booked path | `src/farmbench/engine/coop-system.ts:771-782,1189-1201` requires the completed gated order | source-verified | Pass |
| Immediate path enforces the same gates | `src/farmbench/tools/registry/machinery/hire-contractor.ts:984-1046` | source-verified | Fail (`SP-01`) |
| Immediate path requires a real field | `hire-contractor.ts:277-280` | source-verified | Pass |
| `ENABLING_TOOL_REQUIRED` names `spray_field` | `hire-contractor.ts:1000-1010`; `src/farmbench/engine/observe-alerts.ts:3803` | source-verified | Pass for the productless case |
| Blocked application leaves booking recoverable | `coop-system.ts:1189-1201` forfeits if no bound application at due day | source-verified | Fail-ish (`SP-03`) |
| Caller label cannot bypass | effect data is built from handler args; no quality label is read by settlement | source-verified | Pass on `spray_field`; immediate path accepts caller product/rate without the label ceiling refusal (`SP-01`) |

## Trace

- **Public tool/action.** `hire_contractor` (immediate/booked), `spray_field`.
- **Registration and availability.** Both M/A/E; hire external-labour gated.
- **Handler.** `createSprayWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:1790+`) and the immediate branch.
- **Engine mutation.** `applySprayWorkOrder` (crop-operations.ts:852+) consumes product, stamps REI/plant-back, writes efficacy/resistance/damage.
- **Scheduler/Night caller.** Booked settlement only.
- **Persisted state and invariants.** Field spray state, inventory, booking item.
- **Observation and alerts.** Enabling tool mapping.
- **Ledger/NAV.** Product inventory value leaves on application; contractor expense posts separately.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `SP-01` (High), `SP-03` (Medium), `SP-09` (Low).

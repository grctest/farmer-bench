# Stage 02 — Field conversion and structure — solar array

Gate classification: **Partial (Exposed partial; Reachable/Executed/Effective/Settled pass; Observable partial)**.

## Evidence matrix

| Claim (label) | Source |
|---|---|
| source-verified: crop and converted-field guards | `diversified-enterprises.ts#convertFieldToEnergy:558-574` (`FIELD_HAS_CROP`, `ALREADY_CONVERTED`) |
| source-verified: capital + 10% decommission liability posted as balanced ledger entries | `diversified-enterprises.ts#convertFieldToEnergy:594-622` |
| source-verified: `energyUse` on field and NAV-bearing structure created together | `diversified-enterprises.ts#convertFieldToEnergy:623-676` |
| source-verified: 20-site cap | `diversified-enterprises.ts#MAX_ENERGY_SITES:253`, guard at `:572` |
| source-verified: provider schema omits `technology` | `input-schema-fallbacks.ts#COMMON_TOOL_ARG_KEYS:506-623`, `registry.ts#fallbackInputSchema:256-269` (F-01) |
| source-verified: guard codes are registered | `tools/tool-codes.ts` contains `FIELD_HAS_CROP`, `ALREADY_CONVERTED`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS` |
| committed-artifact: crop development stops through `energyUse` seam | `lat.md/enterprise-economics.md#Diversified enterprises:47` |

## Full implementation trace

Public tool/action: `convert_field_to_energy` / action `convert_field_to_energy`, domain `markets`, phase `M/A/E`, order 131.
Schema/registration: one entry in `diversification.ts#diversificationToolEntries:77-115`; uniqueness asserted by `registry.ts#TOOL_BY_NAME`; generated closed schema accepts `fieldId`/`acres` but not `technology` (F-01). Dispatcher's broad validation schema does accept it.
Availability: no `available` predicate or prerequisite; `availableToolsForState` admits it in M/A/E regardless of cash, field or site count. Cash/crop/cap gates live in the handler, so a correct agent sees the tool before it can succeed.
Handler → engine mutation: handler validates `isEnergyTechnology`, forwards `fieldId`, `technology`, `clock` and optional numeric `acres` to `convertFieldToEnergy`. Engine refuses unknown field, standing crop, existing `energyUse`, cap overflow or cash < quote; otherwise posts `equipment` debit/`cash` credit for capital and `losses` debit/`accounts_payable` credit for decommission, then appends `EnergySite` and a structure with `resaleValueCents = 60%` of capital and sets `field.energyUse`.
Scheduler/Night: no work order; conversion is synchronous. `energyUse` is skipped by agronomy crop development (committed-artifact intent); no Night caller mutates the site.
Observation/alert: `get_enterprise_status` returns the new site and total liability; `buildObservation#diversified` shows a count; opportunity `energy` in `profit-opportunities.ts:200` names `convert_field_to_energy` with `requires: 'capital and a field'`. No post-conversion enabling tool for settlement is published.
Ledger/NAV/settlement: cash falls by capital only; liability is a payable (not cash), reaches NAV once through `scoring.ts#outstandingObligationsCents:1142`; structure enters `collectRawSums:550`. No revenue posts at conversion.
Invariants: `assertDiversifiedState` checks site field-id membership, safe-integer revenue and non-negative liability; `runTick` invokes the hub after each tick.
Evidence class: source-verified; no runtime probe.

## Conclusion

Idempotence holds through the `ALREADY_CONVERTED` guard, and a failed conversion returns the original state with no posting. The conversion capability is not expressible through the provider-facing schema (F-01), so native reachability fails; text-mode is source-reachable only.

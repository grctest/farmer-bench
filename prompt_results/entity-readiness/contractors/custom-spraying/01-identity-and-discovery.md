# Stage 1 - Identity, service id and discovery

**Claim under test:** `spraying` is exactly one provider-visible service with label "Custom spraying", 900c/acre, peak week 16, spread 3, pool 40 and operation `spray`; discovery surfaces agree; the hire tool is hidden when external labour is disabled.

**Verdict: Fully functional.**

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Service id | `src/farmbench/engine/contractor-capacity.ts:20-42` | source-verified | Pass |
| Label | `src/farmbench/engine/contractor-capacity.ts:45-57`; `src/farmbench/tools/registry/machinery.ts:426-436` | source-verified | Pass |
| 900c base | `src/farmbench/engine/contractor-capacity.ts:60-70,330` | source-verified | Pass |
| Peak 16 | `src/farmbench/engine/contractor-capacity.ts:73-83,162` | source-verified | Pass |
| Spread 3 | `src/farmbench/engine/contractor-capacity.ts:86` | source-verified | Pass |
| Pool 40 | `src/farmbench/engine/contractor-capacity.ts:89-99,140-141` | source-verified | Pass |
| Operation `spray` | `src/farmbench/tools/registry/machinery/hire-contractor.ts:776-787` | source-verified | Pass |
| One hire entry | `src/farmbench/tools/registry/machinery/hire-contractor.ts:190-1193`; `src/farmbench/tools/registry/machinery.ts:1990,2058` | source-verified | Pass |
| One market entry | `src/farmbench/tools/registry/machinery.ts:1954-1989,2053-2055` | source-verified | Pass |
| 8-week status quotes | `src/farmbench/tools/registry/machinery.ts:660,676-682,459-509` | source-verified | Pass |
| `contractorSource` | `src/farmbench/tools/registry/foundation.ts:897-989` | source-verified | Pass |
| Hidden when external labour off | `src/farmbench/tools/registry/machinery/hire-contractor.ts:197`; `src/farmbench/tools/registry.ts:971-973`; `src/farmbench/runner/dispatcher.ts:1118-1128` | source-verified | Pass |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Order 72; `available: externalLaborAllowed`; phase `M/A/E`.
- **Handler.** `hireContractorToolEntry.tool.invoke`.
- **Engine mutation.** None in this stage.
- **Scheduler/Night caller.** Not applicable.
- **Persisted state and invariants.** `assertScheduledItems` (`src/farmbench/engine/state/invariants-extra.ts:737-765`).
- **Observation and alerts.** Market tool publishes eight weeks per service; status tool publishes the same market.
- **Ledger/NAV.** None.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

None.

# Stage 1 - Identity, service id and discovery

**Claim under test:** service id exactly `till`, label "Custom tillage", 2,500c/acre, peak 5, spread 3, pool 30, operation `till`; one hire entry and one market entry; status publishes 8 weeks; shared market exposes `contractorSource`; hire hidden without external labour; distinct from `tiling`.

**Verdict: Fully Functional.**

## Evidence matrix

| Aspect | Source symbol (file:line) | Evidence class | Result |
|---|---|---|---|
| Service id | `src/farmbench/engine/contractor-capacity.ts:32-42` | source-verified | Pass |
| Label | `contractor-capacity.ts:45-57`; `src/farmbench/tools/registry/machinery.ts:426-436` | source-verified | Pass |
| 2,500c base | `contractor-capacity.ts:60-70` | source-verified | Pass |
| Peak 5 | `contractor-capacity.ts:73-83` | source-verified | Pass - peak 5, not 6 |
| Pool 30 | `contractor-capacity.ts:89-99` | source-verified | Pass |
| Operation `till` | `hire-contractor.ts:776-787` | source-verified | Pass |
| One hire entry | `hire-contractor.ts:190-1193`; `machinery.ts:1990,2058` | source-verified | Pass |
| One market entry | `machinery.ts:1954-1989,2053-2055` | source-verified | Pass |
| 8-week quotes | `machinery.ts:660,676-682,459-509` | source-verified | Pass |
| `contractorSource` | `src/farmbench/tools/registry/foundation.ts:897-989` | source-verified | Pass |
| External-labour gate | `hire-contractor.ts:197`; `src/farmbench/tools/registry.ts:971-973`; `src/farmbench/runner/dispatcher.ts:1118-1128` | source-verified | Pass |
| Distinct from tiling | separate ids and branches (`hire-contractor.ts:1047-1087`) | source-verified | Pass - tiling installs drainage, till applies field operations |

## Trace

- **Public tool/action.** `hire_contractor`, `get_contractor_market`, `get_machinery_status`.
- **Registration and availability.** Order 72; M/A/E; external-labour gate.
- **Handler.** `hireContractorToolEntry`.
- **Engine mutation.** None here.
- **Scheduler/Night caller.** `settleDueContractorBookings`.
- **Persisted state and invariants.** `assertScheduledItems` (`src/farmbench/engine/state/invariants-extra.ts:737-765`).
- **Observation and alerts.** Market/status.
- **Ledger/NAV.** None here.
- **Evidence class.** Source-verified; no runtime probe.

## Findings

- `TL-09` (Low, documentation): `lat.md/machinery-labor.md:85` says peak 6 for till/plant/drill; source has till 5, plant 6, drill 6.

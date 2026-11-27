# Stage 1 — Identity, catalog and discovery

Verdict: **Not functional**. The infrastructure asset inventory has no `flower_cooler` kind, the opening structures have no cooler row, and the structure state has no bunch-capacity field.

## Seven gates

| Gate | Result | Basis |
|---|---|---|
| Exposed | Fail | No `flower_cooler` literal in `INFRASTRUCTURE_ASSET_KINDS:133` or `scenario.ts#STRUCTURES:83` |
| Reachable | Fail | No inventory kind to inspect or build |
| Executed | Fail | No build/inspect handler call for a cooler |
| Effective | Fail | No condition, setpoints or capacity to mutate |
| Observable and recoverable | Fail | No cooler status or enabling tool |
| Settled and durable | Fail | No asset id or resale basis |
| Repeatable and economical | Fail | Nothing to repeat |

## Evidence matrix

| Claim | Source symbol (file:line) | Observed behavior | Class |
|---|---|---|---|
| Asset kinds are closed | `src/farmbench/engine/infrastructure-assets.ts#INFRASTRUCTURE_ASSET_KINDS:133` | 12 kinds: ditch, culvert, lane, field_entrance, fence, gate, barn, silo, grain_bin, well, pump, generator | source-verified |
| Asset registration is live | `src/farmbench/engine/infrastructure-assets.ts#addInfrastructureAsset:241` | Adds a bounded, typed asset; no flower kind admissible | source-verified |
| Opening structures are fixed | `src/farmbench/engine/scenario.ts#STRUCTURES:83` | Barn (sq_ft), machine shed (sq_ft), grain bin (bu), fuel tank, water system, fence; no cooler | source-verified |
| Structure state has no bunch capacity | `src/farmbench/engine/state/storage-state.ts#StructureState:9` | `capacity`, `capacityUnit`, `condition`, `resaleValueCents`, optional bin-prep and infrastructure link | source-verified |
| Infrastructure tools are generic | `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries:100`, `src/farmbench/tools/registry/storage.ts#storageToolEntries:1388` | Build/inspect/storage actions for known kinds | source-verified |
| Registry is single and visible | `src/farmbench/tools/registry.ts#TOOL_REGISTRY:578`, `#providerVisibleTools:736`, `#exportToolSchemas:802` | No flower entry to register | source-verified |
| Design intent describes infrastructure | `lat.md/land-water.md:55`, `lat.md/tool-catalog.md:47` | Inventory and storage tools documented; no flower cooler | committed-artifact |

## Full trace

1. **Public tool/action + schema.** Generic `build_infrastructure`/`get_infrastructure_status` and storage tools are exposed; no cooler id or bunch argument.
2. **Registration / availability.** `TOOL_REGISTRY:578` and `providerVisibleTools:736` publish generic entries; no shadow registration.
3. **Handler.** Handlers dispatch on published kinds; `flower_cooler` is not one.
4. **Engine mutation.** `addInfrastructureAsset:241` would create the asset; it cannot for an unknown kind.
5. **Scheduler / Night caller.** `advanceInfrastructureNight:1393` runs for registered assets only.
6. **Persisted state + invariants.** `assertInfrastructureState:1292` validates known kinds; no cooler seam exists.
7. **Observation / alert.** `buildObservation:2280` has no cooler view.
8. **Ledger / NAV settlement.** No construction cost or NAV bucket for the cooler.
9. **Exact symbols / evidence class.** Source rows **source-verified**, doc rows **committed-artifact**.

## Findings

FCOOL-01 and FCOOL-02 (Critical). See `findings-and-fixes.md`.

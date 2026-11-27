# Stage 2 — Capability and compatibility

This stage asks whether the header only mounts on a combine, covers exactly corn/corn_early/sorghum/sunflower (and never soybeans via the `corn_early` alias), and whether the one-hour header switch is actually charged. Evidence is `source-verified`; runtime **not re-probed**.

## Seven gates

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `configure_machine` and `harvest_field` schemas admit `headerId`; `headerCoversCrop` is a single predicate. |
| Reachable | Pass | Available in `M/A/E`; no livestock/domain prerequisite; catalog required for the crop-scope check. |
| Executed | Partial | Dispatcher does not silently rewrite a header id; activation rejects unknown/out-of-scope headers. |
| Effective | Partial | Four-crop scope is enforced; `checkMachineConfigure` has no combine predicate and switch hours are only echoed. |
| Observable + recoverable | Pass | `IMPLEMENT_INCOMPATIBLE` with reason and `configure_machine` enabling tool is specific and non-destructive. |
| Settled + durable | Pass | Header id stamped on the machine, `switchKm` added to order distance; no cash movement on a rejected configure. |
| Repeatable + economical | Not verifiable | No fixed-seed probe; switch hour is not an economic cost in any consumer. |

## Evidence matrix

| Claim | Public tool / exact schema | Registration / availability | Handler | Engine mutation | Scheduler / Night caller | Persisted state + invariants | Observation / alert | Ledger / NAV | Source symbols (file:line) | Class |
|---|---|---|---|---|---|---|---|---|---|---|
| Four-crop scope | `harvest_field` `headerId` alias, `configure_machine` `cropId` | one registry entry each | `headerCompatibilityForCrop` + `headerCoversCrop` | rejects out-of-scope at creation/activation | scheduler dispatch repeats verdict | `machine.headerId`, `order.configuredHeaderId` | reason `header crop scope does not cover this crop` | none | `harvest.ts#headerMismatchOutcome:280`; `machinery.ts#headerCoversCrop:527-532`; `registry-work-order-harvest.ts:123-139`; `scheduler/machine-capability.ts:169-200` | source-verified |
| `corn_early` does not widen cover | `headerId=corn_header_8row` on soybean | same | exact `cropScope.includes(cropId)` | mismatch rejection | same | catalog `crop_scope` unchanged | `mismatchLossPct:18` in rejection data | none | `equipment.json:710`; `machinery.ts:527-532` | source-verified |
| Combine-only mount | `configure_machine machineId=<tractor> headerId=...` | same | checks header `kind==='header'` only | **no mount rejection**; header id can be stamped on a tractor | activation repeats gap | `machine.headerId` | no specific code | none | `catalog/equipment.ts:201-204` (load-time only); `registry/machinery-configure.ts:104-118`; `machinery.ts#checkMachineConfigure:463-524` | source-verified |
| One-hour switch | `configure_machine` returns `switchHours` | same | `checkMachineConfigure` | `switchHours = 1` on header change | `switchKm` added to order distance only | no `headerSwitchHours` stamp | result `data.switchHours` | no operator hour debit | `machinery.ts:433,514-520`; `registry/machinery-configure.ts:366-421`; `registry-work-order-activation.ts:643-658,874-875` | source-verified |

## Full trace

1. **Public tool / schema.** `configure_machine` (`tools/registry/machinery-configure.ts#...:22`) and `harvest_field` (`tools/registry/field-work.ts:375-383`) admit `headerId`; `checkMachineConfigure` input is a typed `ConfigureCheck` with `switchHours`, `switchKm`, `attachChanged`, `headerChanged` (`engine/machinery.ts:438-457`).
2. **Registration / availability.** `TOOL_REGISTRY` uniqueness (`registry.ts:432-441`); phase filter `:452-468`; `availableToolsForState:498-517`; alias normalization `registry-types.ts:206,276` means `header_id` reaches the same handler.
3. **Dispatcher.** `invokeToolCore` validates shape/schema before handler (`:1154-1180`); no header-label rewrite occurs; caller value is preserved.
4. **Handler.** `configure_machine` resolves header from `context.catalog.equipment.machines`, requires `kind==='header'`, and previews crop scope if `cropId` supplied (`machinery-configure.ts:90-138`); then calls `checkMachineConfigure` (`:143-160`).
5. **Engine mutation.** `checkMachineConfigure` checks implement power/capability only (`:483-509`) and computes switch hours (`:510-523`); `headerCoversCrop` is an exact `.includes` (`:527-532`). The header id is stamped on the machine (no runtime `mount` check).
6. **Scheduler / Night.** `resolveMachineBinding` and `machineCapabilityVerdict` repeat the header-scope check (`registry-work-order-activation.ts:803-849`, `machine-capability.ts:142-218`); switch km is added to active order distance (`registry-work-order-activation.ts:643-658`).
7. **Persisted state + invariants.** `machine.headerId` / `order.configuredHeaderId` are state fields; `assertStateInvariants` checks unique ids and operation/effectData coupling (`state/invariants.ts:460-466`); no invariant requires header mount === combine.
8. **Observation / alert.** Rejection code `IMPLEMENT_INCOMPATIBLE` carries reason and `enablingTool: 'configure_machine'` (`engine/harvest.ts#headerMismatchAtOrder:309-324`).
9. **Ledger / NAV.** No cash posts on configure; a mounted header's resale remains in the NAV machinery bucket (`scoring.ts:461-462`).
10. **Evidence class.** All source-verified; no runtime probe.

## Finding links

F-02 (switch hour reported, never charged), F-04 (non-combine mount not rejected), F-05 (mismatch priced but unreachable). See `findings-and-fixes.md`.

**Stage verdict: Partially functional.**

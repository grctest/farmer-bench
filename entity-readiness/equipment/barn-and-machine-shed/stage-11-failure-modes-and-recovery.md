# Stage 11 — Failure modes and recovery

**Verdict: Partially functional.** Most tool-level failures return specific, non-destructive codes with recovery paths (UNKNOWN_STRUCTURE, STRUCTURE_AT_FULL_CONDITION, INSUFFICIENT_CASH, HOUSING_FULL, PRECONDITION_FAILED, ALREADY_LAID_UP). Three advertised failures are not enforced as distinct mechanics for these two structures: a storm-broken barn does not lose housing capacity, a flooded shed does not spoil stored machines, and a double sale is implicitly prevented only because the asset is removed. `assertStateInvariants` does not couple structures to herds/machines.

## Gate assessment

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | All recovery tools registered once. |
| Reachable | Pass | No predicates block protect/repair/sale/move. |
| Executed | Pass | Rejections happen before mutation. |
| Effective | Partial | Specific failures for tool-level cases; structural failures not consumed. |
| Observable + recoverable | Partial | Codes specific; storm/flood notices passive (BMS-10); free protection removes the need to recover. |
| Settled + durable | Pass | Rejected operations leave state/ledger unchanged. |
| Repeatable + economical | Partial | Guards fail safely for tool-level cases; structural failures do not. |

## Evidence matrix

| Claim | Class | Source symbol (file:line) | Result |
|---|---|---|---|
| Storm-torn barn has specific non-destructive code and recovery | source-verified | `engine/infrastructure-assets.ts:411-423` notice `STRUCTURE_STORM_DAMAGE`; `tools/registry/machinery-repair.ts:306` repair | Partial — notice is passive (BMS-10); no failure stamp on barn |
| Flooded shed failure/recovery | source-verified | `engine/infrastructure-assets.ts:520-533` notice `FLOOD_ASSET_DAMAGE`; `protect_flood_assets:540` | Partial — mitigation is free/permanent (BMS-04); flood does not spoil `laidUp` machines |
| 20-head capacity loss / overstock attempt / double repair / re-sale | source-verified | `housing.ts:278-292`; `machinery-repair.ts:333-339`; `structures.ts:83-89,164-166` | Partial — capacity loss wrong entity; double repair blocked by full-condition/idempotency; re-sale UNKNOWN_STRUCTURE |
| `assertStateInvariants` prevents failed barn housing full capacity | source-verified | `engine/state/invariants.ts#assertStateInvariants:89`, `:803-808`, `:371-435` | **Fail** — no such cross-seam invariant (BMS-01) |
| Prevents double sale | source-verified | `structures.ts:80-89`; invariant uniqueness `:803-808` | Confirmed (asset removed) |
| Head counts and machine inventory conserved across tick | source-verified | `engine/state/invariants.ts:89`; `assertLedgerBalanced` `engine/ledger.ts:214`; `engine/state/invariants-extra.ts:664` | Confirmed for counters; no structure-occupancy conservation |
| Rejected operation leaves cash/condition/inventory unchanged | source-verified | All rejection branches return `{state, code, ...}` without mutation: `machinery-repair.ts:344-346`, `structures.ts:90-101`, `housing.ts:278-293` | Confirmed |

## Full trace

- **Public tool/action + exact schema.** `repair_structure`, `protect_flood_assets`, `sell_structure`, `move_herd`, `relist`-equivalent (none) — schemas as per stages 1/7/10.
- **Registration/availability predicate.** All registered once; no special predicates; phase M/A/E / `*`.
- **Handler.** Rejection branches: `machinery-repair.ts:313-339` (UNKNOWN_STRUCTURE/VALIDATION_ERROR/STRUCTURE_AT_FULL_CONDITION/INSUFFICIENT_CASH), `structures.ts:73-101` (VALIDATION_ERROR/UNKNOWN_STRUCTURE/PRECONDITION_FAILED), `housing.ts:233-293` (UNKNOWN_ID/HOUSING_FULL), `machinery-logistics.ts:727-750` (UNKNOWN_MACHINE/ALREADY_LAID_UP/INSUFFICIENT_FUNDS).
- **Engine mutation.** No mutation on rejection; successful paths mutate as traced in stages 5/7/10. `applyStructureWeatherDamage` stamps damage and notice, never a `failed` flag on `state.structures`.
- **Scheduler/Night caller.** `advanceInfrastructureNight` (`engine/infrastructure-assets.ts:641-725`) emits `INFRASTRUCTURE_FAILED`/`INFRASTRUCTURE_INSPECTION_DUE` for infrastructure assets only; not for barn/shed structures.
- **Persisted state + invariants.** `assertStateInvariants` hub (`engine/state/invariants.ts:89`) calls `assertStorageAssignments:371`, id uniqueness `:803`, `assertInfrastructureState:146`; none couples a failed structure to housing/lay-up consequences (BMS-01, BMS-08).
- **Observation/alert.** `get_structure_status` exposes damage/protection; `NOTICE_TOOL_BY_CODE` (`engine/observe-alerts.ts:1495-1547`) maps `INFRASTRUCTURE_FAILED` → `repair_infrastructure_asset`, `MACHINE_BREAKDOWN` → `repair_machine`, but not `STRUCTURE_STORM_DAMAGE`/`FLOOD_ASSET_DAMAGE` (BMS-10).
- **Ledger/NAV settlement.** Rejected operations post nothing; successful repairs/sales post once. No insurance settlement for barn/shed storm damage through a structure-specific loss path: `engine/non-crop-insurance.ts#insuredAssetValueCents:440-446` uses current resale; `#deriveNonCropLossCents:487-505` event path requires `event.targetMachineId === policyId`, which structures never satisfy.
- **Exact source symbols.** `engine/state/invariants.ts#assertStateInvariants:89`, `tools/registry/machinery-repair.ts#repair_structure:300`, `tools/registry/structures.ts#sell_structure:63`, `tools/registry/housing.ts#invokeMoveHerd:223`, `engine/observe-alerts.ts#noticeEnablingTool:1550`, `engine/non-crop-insurance.ts#deriveNonCropLossCents:451`.
- **Evidence class.** source-verified; no runtime probe.

## Findings

- **BMS-01 (Critical)** — failed barn does not reduce housing capacity; no invariant enforces it.
- **BMS-04 (High)** — free permanent protection removes the flood failure/recovery loop.
- **BMS-08 (Medium)** — sale leaves dangling herd/machine references.
- **BMS-10 (Medium)** — structural damage notices lack enabling tools.
- **BMS-02 (Critical)** — double repair/NAV mint risk on repeated damaged-basis claims.

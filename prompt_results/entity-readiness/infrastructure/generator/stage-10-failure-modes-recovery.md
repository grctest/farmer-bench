# Stage 10 — Failure modes and recovery — generator

Gate classification: **Partially functional (tool rejections specific; NAV and construct recovery absent)**. Evidence labels: source-verified = read from current src; committed-artifact = dated repo artifact; runtime-probed = executed (none here); historical = prior report/doc. No runtime success is claimed.

## Evidence matrix

| Evidence claim (label) | Source symbol / path |
|---|---|
| source-verified: registration rejects unknown kind, duplicate id, insufficient cash | `src/farmbench/tools/registry/infrastructure.ts:107-125; infrastructure-assets.ts:260-271` |
| source-verified: inspection rejects missing seed and unknown id | `src/farmbench/tools/registry/infrastructure.ts:192-217` |
| source-verified: repair rejects unknown id and insufficient cash | `src/farmbench/tools/registry/infrastructure.ts:232-245` |
| source-verified: three identical failing calls are locked per phase | `src/farmbench/runner/dispatcher.ts:943-970,1159-1174` |
| source-verified: rejected repair cannot post cash or condition | `src/farmbench/tools/registry/infrastructure.ts:236-246` |
| source-verified: repair has no no-op guard | `src/farmbench/tools/registry/infrastructure.ts:230-265` |

## Full implementation trace

Public tool/action: `register_infrastructure_asset`, `inspect_infrastructure_asset`, `repair_infrastructure_asset`, `get_infrastructure_status`.
Reachable/executed: dispatcher locks the third identical failing call for the phase (dispatcher.ts:943-970,1159-1174), so guard paths fail safely rather than looping.
Rejection specifics: `VALIDATION_ERROR` (bad kind/no seed), `INSUFFICIENT_CASH`, `UNKNOWN_ID`, `INSPECTION_DEFECT`. All rejections return the incoming state unchanged and post no ledger entry (source-verified). The scheduler's generic failed-asset pause is less specific (stage 04).
Recovery paths: failed asset -> `repair_infrastructure_asset`; overdue asset -> `inspect_infrastructure_asset`; storm/flood -> `protect_flood_assets` is unavailable for this id (stage 07); lien-blocked sale path is unrelated to this asset and is not credited here. A rejected repair mints neither condition nor cash, but a repeated successful repair recharges (finding F-07).
Evidence class: source-verified; no runtime probe.

## Entity-specific conclusion (generator, due day 100)

NO live consumer of this infrastructure asset. `power-system.ts#generatorUsable` reads `extendedSystems.power` plus the `generator_auto_transfer` AUTOMATION asset (power-system.ts:83-99); `powerAvailable` (:125) reads the same power seam; `refuel_generator` (tools/registry/infrastructure.ts:536) mutates `extendedSystems.power.generatorFuelL`, not the infrastructure `generator` asset. `lowGeneratorReserveAlert` (power-system.ts:523) has NO live caller. The only live consequence of a failed infrastructure generator is the generic work-order/pasture block.

All claims above are source-verified unless a row says otherwise. No dispatcher probe was run, so reachability and success-path outcomes are source-derived only.

# Chisel plow (12 ft) — individual-entity audit

Entity: `chisel_plow_12ft` ("Chisel plow (12 ft)"), catalog `tillage`/`T1`, tractor-mounted, `till` capability.

## Verdicts

- **Overall: Partially functional.** The catalog identity, price/lead-time set, purchase/lease/settlement path, no-till refusal, failed-stand clearing, residue/compaction effects, and auction/resale math are present. The implement-specific control surface is not: a till order needs neither the plow nor a 150 hp tractor, a till pass has no depth or pass-count setting, and the plow's condition never changes soil state or work rate. Two money/NAV-mint or dead-gate defects are ranked Critical/High.
- **Technical support: Partially functional.** Most helpers are live, but the attachment/horsepower gate, condition-to-soil coupling, per-pass settings, lease return, and yard-repair skill gate are broken or bypassable.
- **Economic viability: Not verifiable by source alone.** No fixed-seed 365-day dispatcher probe was authorized; published reference profitability is committed-artifact evidence, not proof of this entity. CP12-001 shows a source-derivable NAV mint, so an unqualified "profitable" claim would be misleading.

## Persona / evidence posture

- Fixed seed: **3** (published profitable reference seed); guard paths reasoned at seed 1. Ruleset: `standard`. Opening: `CANONICAL_OPENING_ID` (`lat.md/state-model.md#Opening scenarios`). Horizon: **365 days / 1460 ticks**.
- **Runtime not re-probed.** Dispatcher probes were not authorized; no `bun test`, full check chain, or live provider was run. Every material claim is labeled **source-verified** (read from current `src/`), **committed-artifact** (dated published artifact only), **runtime-probed** (none in this audit), or **historical** (prior audit folders, IDs/probes only).
- Prior audit folders were consulted only after the source findings were formed, and only to preserve ID/probe conventions; they do not establish current status.

## Finding counts

Critical **2**, High **6**, Medium **6**, Low **2** (16 total). See `findings-and-fixes.md`.

## Stage documents

| Stage | Topic | Verdict |
|---|---|---|
| [stage-1-identity-catalog-acquisition.md](stage-1-identity-catalog-acquisition.md) | Identity, catalog and acquisition | Partially functional |
| [stage-2-work-enabled-compatibility.md](stage-2-work-enabled-compatibility.md) | Work enabled and compatibility | Not functional |
| [stage-3-best-worst-field-conditions.md](stage-3-best-worst-field-conditions.md) | Best and worst field conditions | Partially functional |
| [stage-4-settings-depth-calibration.md](stage-4-settings-depth-calibration.md) | Settings, depth and calibration | Not functional |
| [stage-5-operation-capacity-buffers-refuel.md](stage-5-operation-capacity-buffers-refuel.md) | Operation, capacity, buffers and refuel | Partially functional |
| [stage-6-wear-service-breakdown.md](stage-6-wear-service-breakdown.md) | Wear, service and breakdown | Partially functional |
| [stage-7-repair-parts.md](stage-7-repair-parts.md) | Repair and parts | Partially functional |
| [stage-8-winter-layup-cold-start.md](stage-8-winter-layup-cold-start.md) | Winter lay-up and cold start | Partially functional |
| [stage-9-crop-enterprise-interaction.md](stage-9-crop-enterprise-interaction.md) | Interaction with the crop enterprise | Partially functional |
| [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md) | Resale, auction and NAV | Partially functional |
| [stage-11-failure-modes-recovery.md](stage-11-failure-modes-recovery.md) | Failure modes and recovery | Partially functional |
| [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Profit, invariants and repeatability | Not verifiable |

## Cross-cutting trace skeleton

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:380`, uniqueness asserted at `:431`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`) / `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts:276`) → `invokeTool` (`src/farmbench/runner/dispatcher.ts:798`, idempotency at `:775`) → tool handler → engine mutation → scheduler/Night (`src/farmbench/engine/tick.ts:80`, `src/farmbench/engine/scheduler/index.ts`) → observation (`src/farmbench/engine/observe.ts:1669`) → ledger/NAV (`src/farmbench/engine/ledger.ts:132`, `src/farmbench/engine/scoring.ts:813`) → `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts:89`).

Also see `verification.md` for the exact claim/label ledger and the list of checks deliberately not executed.

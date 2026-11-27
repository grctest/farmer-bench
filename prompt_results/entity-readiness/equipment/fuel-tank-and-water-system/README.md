# Fuel tank / well water system — individual-entity audit

Audit target: the two fixed utilities `fuel_tank` (yard diesel) and `water_system` (farmstead well/stock water) in FarmBench's single-entity readiness series.

## Scope and persona

- **Prompt**: `plan-prompt/equipment-37-fuel-tank-and-water-system.md`, executed once, standalone.
- **Fixed persona parameters recorded for all evidence**: seed `farmer-bench-audit-ftw-37` (chosen, not seed 1), ruleset `standard`, opening scenario `standard` (`CANONICAL_OPENING_ID = 'standard'`), horizon 365 days / 1460 ticks.
- **Evidence label contract**: every material claim below is tagged `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. No dispatcher probe was authorized, so **runtime is not re-probed** and no runtime success is claimed. Source-derived impossibility findings are permitted.
- **Status source**: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` plus all other non-test `lat.md/*.md`, root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not used for status. Prior audits were not used to establish current status.

## Verdicts

| Dimension | Result |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partial** — identity, pricing, delivery, refuel, repair and sale tools mutate real state, but core advertised seams are phantom, advisory-only, or caller-priced |
| Economic viability | **Not verifiable** — source-only; no fixed-seed 365-day dispatcher probe, and two caller-controlled value paths are source-verified |

Finding counts: **Critical 1, High 7, Medium 6, Low 2**.

Top findings: `FTW-01` (phantom fuel observation), `FTW-02` (caller-priced water repair/fill/thaw), `FTW-03` (no `waterSystemStatus`; failed system does not stop stock water in the tick), `FTW-05` (live diesel quote is 118¢/L catalog base, not advertised 120¢/L), `FTW-06` (resale figure double-discounted).

## Documents

| File | Contents |
|---|---|
| `stage-1-identity-catalog-acquisition.md` | STRUCTURES identity, persisted assets, acquisition |
| `stage-2-capability-compatibility.md` | Diesel storage, stock-water supply, cross-entity gates |
| `stage-3-best-worst-conditions.md` | Full/cool tank, bulk buys, elevator fill, frozen water |
| `stage-4-settings-calibration.md` | 120/15/2%/5%/+20¢ and scheduling settings |
| `stage-5-operation-capacity.md` | Integer burn, 5 L reserve, next-morning queue, capacity |
| `stage-6-wear-service-breakdown.md` | Condition decay, damage, failure gate, service |
| `stage-7-repair-parts.md` | `repair_structure`, cost, delay, idempotency |
| `stage-8-winter-storm-flood.md` | Freeze, heated troughs, rotation, storm/flood mitigation |
| `stage-9-crop-livestock-storage-interaction.md` | Field-work gating, herd refusal, shared-litre integrity |
| `stage-10-resale-auction-nav.md` | Disposal price, cash/NAV, scoring |
| `stage-11-failure-modes-recovery.md` | Guard codes and recovery paths |
| `stage-12-profit-invariants-repeatability.md` | 365-day reconciliation, invariants, second year |
| `findings-and-fixes.md` | Ranked findings with exact fixes and regression scenarios |
| `verification.md` | Method, label ledger, gate summary, reproduction boundary |

## Symbol-path corrections (source-verified)

Several paths named in the prompt do not resolve in the current tree; the live equivalents are traced instead:

| Prompt name | Current source |
|---|---|
| `engine/fuel-pricing.ts#dieselQuoteCentsPerL` | `engine/machinery.ts#dieselQuoteCentsPerL` (`fuel-pricing.ts` holds the tiers/constants) |
| `engine/machinery-logistics.ts#scheduleFuelDelivery` | `tools/registry/machinery-logistics.ts#scheduleFuelDelivery` (private handler helper) |
| `engine/water.ts#waterSystemStatus` | **absent**; live gate is `tools/livestock/registry-livestock.ts#waterLivestock` |
| `tools/registry/machinery-repair.ts#repairStructureToolEntries` | `repairToolEntries` with its `repair_structure` entry |
| utility resale via `resaleValueAtCondition` / `auctionRealisedGrossCents` | `tools/registry/structures.ts#structureSaleGrossCents` + `auctionSettlement` (machine helpers are not on the structure path) |
| `engine/scenario.ts#STRUCTURES` | present but module-private (`const STRUCTURES`, `scenario.ts:60`) |

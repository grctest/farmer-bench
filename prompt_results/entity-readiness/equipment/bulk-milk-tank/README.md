# Bulk milk tank (`bulk_tank`) — standalone entity audit

Scope: one catalog construct-capable specialist asset, "Bulk milk tank (2000 L)", through a 365-day season. Everything about this tank a benchmark farmer would need to reason about is in scope; the wider dairy, feed formulation, milk marketing and the parlor as a separate asset are out of scope except where cooling directly depends on cows, a tank, power or a buyer.

## Audit contract actually used

- **Sources first.** Findings were derived from current `src/` before prior audits were consulted. Prior reports were used only to preserve historical labels (`agent-readiness-v4/milk-component-scc-farmer`, `agent-environmental-readiness/heat-milk-cold-chain-farmer`); none establishes current status.
- **Design docs read.** All non-test `lat.md/*.md` (excluding `lat.md/tests/**`), plus root `README.md` and `CHANGELOG.md`. Current implementation map: `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used for status.
- **Fixed evidence frame:** seed **3**, ruleset **`standard`**, opening scenario **`standard`** (`CANONICAL_OPENING_ID`, `src/farmbench/engine/state/opening-scenarios.ts:23`), horizon **365 days × 4 phases = 1,460 ticks** (`src/farmbench/engine/clock.ts#PHASE_WINDOWS`). Seed 3 is recorded because it is the published profitable reference seed; no profitability is inferred for this entity from that seed.
- **Evidence labels.** Every material claim is marked `source-verified`, `committed-artifact`, `runtime-probed`, or `historical`. No dispatcher probe, `bun test`, full check chain or live provider was run. **Runtime behavior is not re-probed**; no runtime success is claimed.
- **No mutations.** Source, tests, catalogs, configuration and `lat.md/` were not modified.

## Verdicts

| Dimension | Verdict |
|---|---|
| **Overall** | **Partially functional** |
| Technical support | **Partial** — the dairy cold-chain loop is live on the *herd* seam, but the `bulk_tank` machine itself does not participate in it; acquisition/wear/repair/sale mechanics are live but largely cosmetic to cooling |
| Economic viability | **Not verifiable** from source-only evidence; no fixed-seed runtime probe was authorized and generic reference profitability does not establish tank-level profitability |

The loop is partially implemented: catalog identity and prices, buy/lease/sell/auction, wear, repair, lay-up and the graded milk-temperature model all exist and are wired to real state, but the four construct-level elements that define *this entity* — machine-to-herd binding, the 2,000 L cap, thermostat calibration, and machine condition reaching cooling math — are not live.

## Findings summary

14 findings: **2 Critical, 6 High, 5 Medium, 1 Low**. See [findings-and-fixes.md](findings-and-fixes.md).

Top findings: **BT-01** (machine disconnected from dairy cooling), **BT-02** (no `milk_storage` operation / no 2,000 L cap / no pickup gate), **BT-03** (lease never returned and `leased` flag never persisted), **BT-04** (dumped milk posts no ledger loss), **BT-05** (maintenance quote ≠ night charge).

## Stage documents

Each stage carries an evidence matrix and the full trace: public tool/action + exact schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state + invariants, observation/alert, ledger/NAV settlement, exact source symbols with file:line, and evidence class.

| §3 stage | Document | Gate result |
|---|---|---|
| 1. Identity, catalog and acquisition | [stage-1-identity-catalog-acquisition.md](stage-1-identity-catalog-acquisition.md) | Partial — prices/lead correct; lease never returned; no specialist-domain gate |
| 2. Work enabled and compatibility | [stage-2-work-enabled-compatibility.md](stage-2-work-enabled-compatibility.md) | Partial — `construct` live as a label; no `milk_storage`, no 2,000 L cap, no herd/milk-source binding |
| 3. Best and worst conditions | [stage-3-best-worst-conditions.md](stage-3-best-worst-conditions.md) | Partial — real ambient/weather tick physics; no lid/sun/ventilation/shade state; no tank observation |
| 4. Settings, temperature targets, calibration | [stage-4-settings-temperature-calibration.md](stage-4-settings-temperature-calibration.md) | Partial — 3/4/9 °C wired; no thermostat calibration seam; caller cannot forge temperature |
| 5. Operation, capacity, buffers and energy | [stage-5-operation-capacity-buffers-energy.md](stage-5-operation-capacity-buffers-energy.md) | Partial — milk/volume loop real; no shared 2,000 L volume, no pickup tool, no explicit loss posting |
| 6. Wear, service and breakdown | [stage-6-wear-service-breakdown.md](stage-6-wear-service-breakdown.md) | Partial — wear/hazard live on work orders; condition never reaches cooling; service not auto-due |
| 7. Repair and parts | [stage-7-repair-parts.md](stage-7-repair-parts.md) | Partial — repair charges/disables machine; cooling unaffected; yard skill gate bypass for owner |
| 8. Winter lay-up and cold start | [stage-8-winter-layup-cold-start.md](stage-8-winter-layup-cold-start.md) | Partial — lay-up cost/state persist; cold-soak branch unreachable for a fuel-less tank |
| 9. Interaction with the dairy enterprise | [stage-9-dairy-enterprise-interaction.md](stage-9-dairy-enterprise-interaction.md) | Partial — milk→cool→dump→quality→cash is live; entirely on the herd seam, not the tank asset |
| 10. Resale, auction and NAV | [stage-10-resale-auction-nav.md](stage-10-resale-auction-nav.md) | Partial — settlement once, gates hold; age from engine hours distorts value; no lease return |
| 11. Failure modes and recovery | [stage-11-failure-modes-and-recovery.md](stage-11-failure-modes-and-recovery.md) | Partial — specific rejections and recovery paths exist; enabling-tool hint and cap gate wrong |
| 12. Profit, invariants and repeatability | [stage-12-profit-invariants-repeatability.md](stage-12-profit-invariants-repeatability.md) | Not verifiable — invariants/tick chain source-verified; no runtime 365-day probe; economics unproven |

## Cross-cutting trace spine

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:380`) → uniqueness assertion (`:432`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`) → dispatcher `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`, schema choice at `:54`) → `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts:276`) → `invokeTool` (`src/farmbench/runner/dispatcher.ts:798`, validation `:1169`, normalization `:1387`) → handler → engine mutation → `runTick` (`src/farmbench/engine/tick.ts:80`) / Night systems (`CANONICAL_SYSTEM_ORDER` `:26`) → `buildObservation` → `postLedgerEntry` (`src/farmbench/engine/ledger.ts:132`) → `scoreFarmRun` (`src/farmbench/engine/scoring.ts`) → `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).

## Evidence-class key

- `source-verified` — read directly from current `src/` at the cited file:line in this audit.
- `committed-artifact` — a dated committed file (e.g. `src/farmbench/catalog/data/equipment.json`), not proof of today's runtime.
- `runtime-probed` — a fixed-seed dispatcher execution. **None in this audit.**
- `historical` — a prior audit's dated claim, used only for IDs/probes.

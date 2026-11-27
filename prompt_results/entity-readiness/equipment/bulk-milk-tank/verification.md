# Verification — bulk milk tank (`bulk_tank`) audit

## Frame actually used

| Parameter | Value | Evidence class |
|---|---|---|
| Seed | **3** (published profitable reference seed; not assumed to prove this entity) | committed-artifact |
| Ruleset | **`standard`** | committed-artifact |
| Opening scenario | **`standard`** — `CANONICAL_OPENING_ID` at `src/farmbench/engine/state/opening-scenarios.ts:23` | source-verified |
| Horizon | **365 days × 4 phases = 1,460 ticks** — `PHASE_WINDOWS` / `SEASON_HORIZON_DAYS` | source-verified |
| Dispatcher probe | **Not authorized; not run** | — (no `runtime-probed` claims) |
| `bun test` / full `check` chain / live providers | **Not run** | — |

## Contract checks performed

1. **Read the design docs first.** All non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `.cache/**`), root `README.md` and `CHANGELOG.md` were read before source analysis. Current map files were treated as implementation status; `plans/` and `deferred/` were not used for status.
2. **Source-first.** Every finding was formed from current `src/` before consulting prior audits. Prior reports (`agent-readiness-v4/milk-component-scc-farmer`, `agent-environmental-readiness/heat-milk-cold-chain-farmer`) were read only to preserve IDs/probes and are labeled `historical`. Two v4 findings were independently confirmed **closed in current source**: caller `tankTempC` no longer drives the block decision (`src/farmbench/tools/livestock/registry-livestock.ts:826-844`), and herd observation now publishes tank/cooler fields (`src/farmbench/engine/observe-views.ts:1682-1716`).
3. **No mutations.** Source, tests, catalogs, config and `lat.md/` were not modified. Deliverables were written only to `entity-readiness/equipment/bulk-milk-tank/`.

## Trace spine verified

`TOOL_REGISTRY` (`src/farmbench/tools/registry.ts:380`) → uniqueness assertion (`:432-441`) → `providerVisibleTools` (`:520-522`) / `exportToolSchemas` (`:586-645`) → `availableToolsForState` (`:498-517`) → `validateToolArgs` (`src/farmbench/runner/tool-validation.ts:39`, schema choice `:54`) → `normalizeToolArgKeys` (`src/farmbench/tools/registry-types.ts:276-294`) → `invokeTool` (`src/farmbench/runner/dispatcher.ts:798`, validation `:1169`, normalization `:1387`) → handler → engine mutation → `runTick` (`src/farmbench/engine/tick.ts:80-105`, order `:26-43`) → `buildObservation` → `postLedgerEntry` (`src/farmbench/engine/ledger.ts:132-157`) → `scoreFarmRun` (`src/farmbench/engine/scoring.ts:461-462`) → `assertStateInvariants` (`src/farmbench/engine/state/invariants.ts`).

## Specific checks required by prompt §4

| Check | Result | Evidence |
|---|---|---|
| Every named helper has callers | Mostly yes; `storageCapacityAvailable` callers are grain-only; `repairPartsDelayDays` only internal; `milkSccDiscountFactor`/`checkMachineConfigure` are live but outside milk cooling | source-verified caller map |
| Rollback / rejected paths debit nothing | Holds for repair, buy/lease, lay-up, cool/service, auction listing/settle | source-verified (before `applyEffects` returns) |
| Duplicate registrations | None: single `buy_machine`, `lease_machine`, `sell_machine`, `configure_machine`, `repair_machine`, `manage_dairy`, `lay_up_machine`, auction entries; registry throws on duplicates | source-verified `registry.ts:432-441` |
| Schema parity | Gaps at `buy_machine`/`lease_machine` options and `lay_up_machine` alias (BT-09); `manage_dairy` keys align | source-verified vs `input-schema-fallbacks.json` |
| Caller-controlled economics | Pump prices, parts-in-stock, peak season, reserve price validated/derived from state; caller `tankTempC` is ignored for outcome | source-verified |
| Units / integers | Milk units are herd accumulator with non-negative finite invariant, no integer quantization and no capacity; cash via canonical money helpers | source-verified `invariants-livestock.ts:262-273` |
| ID uniqueness | Machine ids unique in registry/invariants; notice ids deduplicated via `uniqueNoticeId`; listing ids unique per machine/tick | source-verified |
| Phase / horizon | Mutations M/A/E; reads `*`; `schedule_maintenance` E-only; Night non-interactive; 365-day horizon enforced by dispatcher | source-verified |
| Tick persistence | Machine condition/hours/resale/lay-up/service stamps and herd tank/cooler/product units persist across ticks/year index | source-verified |
| Engine vs prior audits | Prior v4 fixes re-derived from current code, not copied | source-verified / historical |

## Seven-gate summary (across all stages)

| Gate | Result |
|---|---|
| Exposed | Pass for machinery/dairy tools; Fail for `milk_storage` (absent), thermostat calibration (absent), milk pickup (absent) |
| Reachable | Partial — specialist gating absent (BT-14); cooler failure 0.02/yr (BT-08); collect needs parlor not tank (BT-01) |
| Executed | Pass for buy/lease/repair/lay-up/auction and `dairyTankTick`; work-order `construct` has no tank effect |
| Effective | Partial — cooling/quality/cash change on the herd seam, not the tank asset; no 2,000 L effect |
| Observable + recoverable | Partial — graded share tool exists but observation/alerts misleading (BT-07); cold-start recovery notice-only |
| Settled + durable | Partial — cash/NAV post once and state persists; dump loss and lease return absent (BT-04, BT-03) |
| Repeatable + economical | Not verifiable — no runtime probe; source shows structural gaps that prevent tank-attributable economics |

## What was NOT verified

- No dispatcher path was executed, so no claim of runtime success for any tool call.
- No 365-day seeded reconciliation, no second-year persistence comparison, no counterfactual showing the tank changes NAV/cash.
- Generic scripted-year profitability (`committed-artifact`) is not evidence for this entity.
- Source arithmetic can establish the absence of a loop (BT-01, BT-02, BT-06) and the near-unreachability of the cooler event (BT-08); it cannot establish that a dispatcher call succeeds.

## Final verdict

- **Overall: Partially functional.**
- **Technical support: Partial.**
- **Economic viability: Not verifiable** from source-only evidence; the current model has no path from the tank asset to milk revenue and no runtime probe was authorized.

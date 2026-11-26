# Verification — row-crop tractor (300 hp)

## Method and constraints honored

- Read prompt §1–6 in full first; read all existing non-test `lat.md/*.md` that bear on machinery/catalog/simulation/tools/finance/scoring/invariants, plus root `README.md` and `CHANGELOG.md`. Several prompt-named docs (`machinery.md`, `equipment-acquisition.md`, `auctions.md`, `fuel.md`, `storage-logistics.md`, `observe.md`, `tick.md`, `tool-domains.md`) do not exist as files under `lat.md/`; their intent is covered by neighboring docs and by source. No `plans/` or `deferred/` file was used for status.
- Current implementation map consulted: `lat.md/agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md` (treated as committed-artifact/historical snapshot, not proof of current behavior).
- SOURCE-FIRST: all findings were derived from `src/` before any prior-audit folder was consulted. Prior `agent-readiness*`/`code-quality*` folders contain no `row_crop_tractor_300` reference, so no IDs were inherited.
- `lat search` returned no results (no LLM key); `lat locate`/direct reads were used instead.
- **Not run:** `bun test`, `bun run check`/full gate chain, any live provider, any dispatcher probe (no operator authorization). Runtime behavior is explicitly **not re-probed**; there are zero `runtime-probed` claims in this folder.

## Trace chain checked (source-verified unless noted)

1. `TOOL_REGISTRY` construction and unique-name assertion — `src/farmbench/tools/registry.ts:380-441`.
2. `providerVisibleTools` / `exportToolSchemas` and closed fallback schemas — `src/farmbench/tools/registry.ts:520-522,586-620`; `src/farmbench/tools/input-schema-fallbacks.ts:574-590`; `src/farmbench/tools/input-schema-fallbacks.json` (buy/lease/refuel/repair/configure/calibrate/lay-up/auction keys all present; no duplicate registrations found for the twelve machine tool names).
3. `availableToolsForState` / session availability and phase locks — `src/farmbench/tools/registry.ts:498-517`; `src/farmbench/runner/dispatcher.ts:1014-1135`.
4. `validateToolArgs` / `normalizeToolArgKeys` / `invokeTool` — `src/farmbench/runner/tool-validation.ts:39-71`; `src/farmbench/runner/dispatcher.ts:881-1179,1385-1389`; idempotency at `:774-823`.
5. Handlers → engine mutations — `src/farmbench/tools/registry/machinery.ts`, `machinery-configure.ts`, `machinery-logistics.ts`, `machinery-repair.ts`, `machinery-auction.ts`; `src/farmbench/engine/equipment-acquisition.ts`, `machinery.ts`, `calibration.ts`, `fuel-pricing.ts`, `machinery-system.ts`.
6. Scheduler/Night callers — `src/farmbench/engine/scheduler/index.ts:369-...`; `src/farmbench/engine/scheduler/capacity.ts:80-110`; `src/farmbench/engine/scheduler/machine-capability.ts:68-219`; `src/farmbench/engine/tick.ts:26-43,80-106`; `src/farmbench/engine/machinery-system.ts:144-376`.
7. Observation/alerts — `src/farmbench/engine/observe.ts:1669-1906`; `src/farmbench/engine/observe-views.ts:2058-2109,2215-2237`; `src/farmbench/engine/observe-alerts.ts:717-720,921-945,1495-1520`.
8. Ledger/NAV settlement — `src/farmbench/engine/ledger.ts:132-245`; `src/farmbench/engine/effects.ts:136`; `src/farmbench/engine/scoring.ts:461-462,656-686,813-855`; `src/farmbench/engine/state/invariants.ts:89-151,789-844,896-903`.

## Seven gates (summary)

| Gate | Result | Notes |
|---|---|---|
| Exposed | Pass with defect | Exactly one registry entry per machine tool, correct `machinery` domain, provider-visible, closed schemas admit all handler keys. `lay_up_machine` has a hand-written schema with only `machineId`. No shadow/duplicate registrations found. |
| Reachable | Partial | Cash/capacity/delivery paths are source-reachable; new purchase needs financing at standard opening. Auto-dispatch power gate missing (F05). Leased ownership seam unreachable as a guard (F01). |
| Executed | Partial | Handlers mutate state and ledger synchronously; dispatch validation/normalization route correctly; Night systems run and breakdown/dry-tank pause bound orders. Switch-time execution is cosmetic (F04). |
| Effective | Partial | Wear/fuel/service/breakdown/repair/lay-up/auction all change persisted variables; planter calibration outcome is notice-only (F03); power mismatch silently accepted on auto-dispatch (F05). |
| Observable and recoverable | Partial | `get_machinery_status` discloses all tractor state; breakdown pause names `repair_machine`/`activate_work_order`. Machine notices lack enablingTool and are truncation-prone (F07); tank-dry pause has no dedicated alert branch. |
| Settled and durable | Partial | Balanced postings, cash reconciliation, machinery NAV bucket and invariants survive ticks. Cold exposure corrupts the resale/NAV basis (F02); 500-km service clock absent (F06). |
| Repeatable and economical | Not verified | Guard paths are source-fail-safe for mud/frost/grounding/lead-time/delivery, but no fixed-seed 365-day or second-season run was authorized. Economic viability not established. |

## Claims by evidence class

- **source-verified**: catalog identity/prices/lead/fleet omission; all helper formulas and handlers; registry/dispatcher plumbing; Night wiring; ledger/NAV/invariants; all twelve findings.
- **committed-artifact**: `README.md`/`CHANGELOG.md` profitability and remediation statements; `lat.md` design intent; `docs/reference/scripted-year-baseline.json` headline figures (quoted only as dated artifacts, never used to prove current entity behavior).
- **historical**: prior `agent-readiness*`/`code-quality*` narratives (not used for current status; no entity-specific IDs found).
- **runtime-probed**: none.

## Arithmetic derived from source (not runtime evidence)

- New purchase 16,000,000¢ > standard opening cash 10,000,000¢ → requires `financed: true` (equipment loan ceiling 20,000,000¢). Used 8,400,000¢ leaves 1,600,000¢; lease 360,000¢/month (first due now, 11 scheduled, total 4,320,000¢).
- Fuel: 26 L/h; yard base 120¢/L + 15¢/L delivery = 135¢/L undiscounted → 3,510¢ per engine-hour before bulk tiers; 500 L tank ≈ 19.2 h at nameplate burn; 5 L reserve leaves 495 L usable.
- One 8-point summer-diesel cold exposure on a new unit writes 14,720,000¢ resale vs canonical 11,040,000¢ (F02).
- Lead 21 days: ordered day 1 → delivered day 22; ordered day 360 → day 16 of year 2 (source derivation via `dayOrdinal`).

## Post-task checklist

- No source, test, catalog, config or `lat.md/` file modified; no sibling entity folder touched. `lat.md/` needs no update because this audit writes only to `entity-readiness/`.
- `lat check` was invoked as required by `AGENTS.md` and returned an undifferentiated "Check failed"; the `lat` CLI is not on `PATH` in this environment and no diagnostic detail was surfaced. This audit made no change to `lat.md/` or source, so any graph failure is pre-existing and unrelated to these deliverables. All source-symbol references in these documents were verified by direct reads of current `src/`; no `[[wiki]]` syntax was introduced into `entity-readiness/`.

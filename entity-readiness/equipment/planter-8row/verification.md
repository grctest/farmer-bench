# Verification record — `planter_8row` audit

## Method actually performed

1. Read all non-test Markdown files directly under `lat.md/` (excluding `tests/**` and `.cache/**`), plus root `README.md` and `CHANGELOG.md`. Current implementation map treated as `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. No `plans/` or `deferred/` file was used for status.
2. Formed intent from those docs, then re-derived reality from current `src/farmbench/**` before consulting any prior audit. **No prior audit file was read at all**; no finding ID was inherited.
3. Traced `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → scheduler/Night → observation → ledger/scoring → invariants for every stage.
4. Searched callers of every named helper (including negative searches that produced F-01, F-02, F-03, F-04, F-11).
5. **Did not run** `bun test`, the full check chain, `lat` CLI validation of source, dispatcher probes, or any live provider.

`lat search` was attempted and returned no results (no semantic-search key configured); `lat locate`/direct reads were used instead.

## Source symbols checked (all `source-verified` unless noted)

| Area | Symbols (file:line) | Result |
|---|---|---|
| Catalog | `catalog/equipment.ts:8-29` `EQUIPMENT_OPERATIONS`; `164-197` `parseEquipmentCatalog` (duplicate-ID guard 171-175); `211-215`/`224-242` power/orphan checks; `catalog/data/equipment.json:86-110` row; `895-899` fleet row | Matches advertised identity/prices/75 hp/6.1 m/5 ac/h/0-day/condition 65/1,000,000¢ |
| Acquisition | `engine/equipment-acquisition.ts:17-44` `buyMachine`, `71-76` `leaseMachineCostCents`; `tools/registry/machinery.ts:309-505`, `683-839` | Used condition 58/2,000 h; options priced; cash via ledger once |
| Registry/plumbing | `tools/registry.ts:113-193`, `380-429`, `432-441`, `471-473`, `498-517`, `520-522`, `586-645`; `runner/tool-validation.ts:39-71`; `runner/dispatcher.ts:481`, `774-775`, `804-867`, `937`, `1073-1089`, `1169-1179`, `1387` | Single registration, uniqueness assertion, phase/domain predicates, validation+normalization+idempotency present |
| Calibration | `engine/calibration.ts:35-63`, `66-84`, `103-108`, `177-178`, `202-230`, `233-235`, `257-269`; `engine/machinery-system.ts:3-11`, `297`, `464-490`, `620-716`; `tools/registry/machinery-logistics.ts:41-179` | Stamp/notice/fuel live; **no stand consumer (F-01)**; no-kind free +1 (F-05); no lay-up/freeze gate (F-09) |
| Wear/service/breakdown | `engine/machinery.ts:95-118`, `150-172`, `175-221`, `331-335`, `401-408`, `463-524`; `engine/machinery-system.ts:159-260`, `493-533`, `1139-1235`; `engine/scheduler/index.ts:598-620` | All formulas live; work rate reduces acres; maintenance quote mismatch (F-06) |
| Repair/parts | `engine/machinery.ts:536-597`; `tools/registry/machinery-repair.ts:29-293`; `engine/scheduler/machine-capability.ts:74-91` | Downtime/parts/express/ledger live; owner skill bypass (F-08) |
| Lay-up/cold | `engine/machinery-system.ts:968-1057`, `1064-1136`; `engine/machinery.ts:939-944`, `997-1028`; `tools/registry/machinery-logistics.ts:708-...` | 8,500¢ and 8%/6-night caps live; planter exempt (F-07) |
| Capacity/binding | `tools/registry-work-orders.ts:316-326`, `1453-1533`; `tools/registry-work-order-planting.ts:385-1123`; `tools/registry-work-order-activation.ts:753-884`; `engine/scheduler/machine-capability.ts:68-219`; `engine/physics.ts:33-100`; `engine/scheduler/work-orders.ts:445`, `847`, `863`; `catalog/economics.ts:148-163` | Catalog capacity/width not consumed (F-02); power/attachment gate incomplete (F-03) |
| Compaction/options | `engine/machinery.ts:677-725`; `engine/crop-operations.ts:96-143`; `engine/crop-completion.ts:439-740`; `engine/soil-grading.ts:93` | Options real; weight seam conditional on bound machine (F-04) |
| Disposal/NAV | `engine/machinery.ts:1107-1123`, `1195-1319`; `tools/registry/machinery-auction.ts:115-315`; `engine/scoring.ts:452-518`, `657-665`; `engine/state/invariants.ts:795`, `842`, `896-905` | Engine-derived auction, status guards, NAV buckets and invariants present |
| Tick/settlement | `engine/tick.ts:20-35`; `engine/systems.ts:192`; `engine/ledger.ts#postLedgerEntry`; `engine/effects.ts#applyEffects:104-118`; `engine/observe.ts:127-185`, `512-533`, `1297-1299` | Canonical order and observation fields present |

## Gate coverage

Every stage document contains a seven-gate table (Exposed, Reachable, Executed, Effective, Observable+recoverable, Settled+durable, Repeatable+economical) and the full trace (public tool/schema, registration/availability predicate, handler, engine mutation, scheduler/Night caller, persisted state+invariants, observation/alert, ledger/NAV settlement, exact source symbols, evidence class). The cross-stage summary is at `stage-12-profit-invariants-repeatability.md`.

## Evidence-class inventory in this folder

| Class | Used for | Count of stage rows/claims |
|---|---|---|
| `source-verified` | Every implemented/not-implemented claim derived from current `src/farmbench/**` in this pass | All stage matrices |
| `committed-artifact` | Published whole-farm reference profitability (explicitly **not** entity proof) | Stage 12 only |
| `runtime-probed` | **None** — no dispatcher probe was authorized or executed | 0 |
| `historical` | **None** — no prior audit content was read | 0 |

## What is intentionally **not** claimed

- No success path is claimed to have executed in a dispatcher; "Pass" gates are source-level wiring judgments only.
- No fixed seed was selected or replayed; no entity-specific NAV/profit number is asserted.
- No `bun test`, `bun run check`, `lat check`, catalog check, or live model provider was run as part of this audit.
- Lease-return removal and a dedicated implement cold-soak seam were searched but not fully traced; they are noted, not ranked, to stay inside the planter scope guardrails.
- Prior audits, plans and deferred documents were not consulted for status, so no "FIXED/REGRESSED" transition is asserted relative to them.

## Consistency checks performed on the deliverables

- Directory contains exactly: `README.md`, 12 `stage-N-*.md` files (one per §3 stage), `findings-and-fixes.md`, `verification.md`.
- Finding IDs F-01…F-11 are unique, severity counts in `README.md` match `findings-and-fixes.md` (1 Critical / 4 High / 4 Medium / 2 Low), and each finding has one exact fix site plus positive and negative regression scenarios.
- Verdicts are consistent: Overall **Partially functional**; Technical support **Partially functional**; Economic viability **Not verifiable**.
- No source, test, catalog, config, `lat.md/`, or sibling audit folder was modified.

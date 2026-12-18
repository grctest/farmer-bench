# Findings and fixes — records-and-logbook farmer (v6 re-run)

Ranking: **Critical** (core-loop blocker, state corruption, harness crash, money mint) · **High** (advertised capability dead, materially misleading, economically exploitable, major compliance gap) · **Medium** (partial mechanic, hidden state, material agent friction) · **Low** (localised schema/document/helper drift).

All findings below are **source-verified** unless labelled otherwise. No runtime probe was run, so no finding claims runtime success. Prior-audit IDs are preserved where known.

---

## Medium findings

### M-38-1 — One unbound log entry clears several work orders (still open; = R-38-01)

- **Where:** `src/farmbench/engine/operations-log.ts#allDueRecords`, lines 268-274; reachable through `tools/registry/records.ts#file_log_entry` (unbound path) and read by `#recordsDue`, `#operationsLogCoverage`, `engine/observe-views.ts#operationsLogAlerts`.
- **Evidence:** `allDueRecords` treats an entry as recorded when `(entry.workOrderId === order.id && entry.action === order.operation) || (entry.workOrderId === undefined && entry.action === order.operation && entry.targetId === order.fieldId)`. `file_log_entry` accepts any 1-64 char `action` and optional `targetId` at zero cost, and does not reject duplicate unbound entries. Verification, by contrast, only accepts `workOrderId`-bound rows (`engine/verification.ts#loggedWorkOrderIdsFor`, lines 300-311). One `file_log_entry {action:'plant', targetId:'F-001'}` therefore makes coverage read 100% and clears every `plant` due row on F-001 with no per-order evidence.
- **Exact fix:** In `operations-log.ts#allDueRecords`, delete the unbound `||` branch (lines 271-273) so a due record is cleared only by `entry.workOrderId === order.id && entry.action === order.operation`. Optionally add a warning field (`ambiguousUnboundMatch`) to `get_records_status` when an unbound entry's action/target could match a due order, so the agent sees the shortcut is not credited. Alternatively require `file_log_entry` to carry a `workOrderId` whenever it claims to close a due record. No ledger or schema change is needed.
- **Positive regression:** complete two `plant` work orders on field `F-001`; file one unbound entry `{action:'plant', targetId:'F-001'}`; assert `recordsDue` still lists both ids and `operationsLogCoverage < 100`. Then file one bound entry per order; assert both ids clear and coverage = 100.
- **Negative regression:** a bound entry with the wrong `action` or wrong `workOrderId` must still leave the order due (`WORK_ORDER_ACTION_MISMATCH` / `UNKNOWN_WORK_ORDER`), and a bound entry for an already-filed order must return `ALREADY_FILED`.
- **Evidence class:** source-verified.

### R-38-02 — Never filing is cheaper than filing late (still open; owner-policy decision noted in `core_plans/_work/digests/C40b-scenario-perspectives.md:177`)

- **Where:** `src/farmbench/engine/compliance.ts#sweepComplianceFilings`, lines 339-446; `engine/compliance-system.ts#evaluateComplianceFiling`, lines 181-209; `tools/registry/compliance.ts#file_report`, lines 554-628.
- **Evidence:** For a never-filed requirement, the sweep runs each night; on the first night with `clock.day > dueDay` it computes `daysLate = clock.day - dueDay` (typically 1) and posts one capped penalty, then writes `missing:<id>:<year>` and returns early on all later nights. A filed-late report is evaluated on its own `filedDay`, so `file_report` on day 150 for the acreage report due day 137 yields `13 × 2,500 = 32,500c`, versus `1 × 2,500 = 2,500c` for never filing. A diligent on-time filer pays 0; the inversion only penalises late filers.
- **Exact fix:** In `sweepComplianceFilings`, when `missing && clock.day > dueDay`, price from `dueDay` to the annual cap on **every** subsequent night until a filing is recorded (remove the early `missing:` marker write, or make the marker store the days charged and charge the incremental delta each night). Keep `missing:<id>:<year>` only once a filing exists or the cap has been reached, so total never-filed exposure ≥ late-filed exposure at the same current day. Reuse `compliancePenaltyCents` and the existing `fines`/`cash` posting plus once-key so no double posting.
- **Positive regression:** leave `acreage_report` unfiled, advance 20 nights past day 137; assert cumulative penalty reaches `penaltyCapCents = 75,000` and exactly one `COMPLIANCE_PENALTY` notice per night. File on day 150; assert penalty ≤ 75,000 and ≥ never-filed penalty at day 150.
- **Negative regression:** file on day ≤137; assert zero penalty and no `missing:` marker. Re-run the sweep twice on the same night; assert the penalty posts once.
- **Evidence class:** source-verified.

### F-38-06 — `file_log_entry` provider schema hides `actor` and `work_order_id`

- **Where:** `src/farmbench/tools/registry.ts#mutationToolArgKeys` (391-413) and `#fallbackInputSchema` (435-465); `tools/input-schema-fallbacks.ts#fallbackArgKeysFor` and `TOOL_ARG_KEYS_BY_NAME['file_log_entry']`; `tools/registry/records.ts#file_log_entry` handler; `tools/registry-types.ts#normalizeToolArgKeys`.
- **Evidence:** The handler reads `actor`, `work_order_id`/`workOrderId`, `targetId`, `note`, `action`. Dispatch validation uses `validationSchemaFor('documents', true)`, whose key set includes `actor` and `work_order_id` via `ALL_TOOL_ARG_KEYS`, so both are accepted. But the provider-facing `inputSchema` is generated: `fallbackInputSchema` keeps only keys whose words appear in the description/name/action. The description says "action, optional target and note" — no "work order", no "actor" — so `work_order_id`/`workOrderId` and `actor` are filtered out. `exportToolSchemas` therefore advertises neither. An agent cannot discover that it may bind a log entry to a work-order id (the path verification actually requires).
- **Exact fix:** Give `file_log_entry` a hand-written `inputSchema` in `records.ts` with `type:'object'`, `additionalProperties:false`, `properties` for `action` (string 1..64, required), `actor` (string), `targetId`/`target_id` (string), `note` (string), `workOrderId`/`work_order_id` (string) — and keep `validationInputSchema` alias-expanded. Or extend `AUDITED_TOOL_ARG_KEYS['file_log_entry']` with `actor` and `work_order_id` marked `honoured` and teach `mutationToolArgKeys` to keep honoured keys. Add a `tests/unit/tool-schema-parity.test.ts` row asserting every `stringArgAny`/`numberArg` read in `records.ts` appears in `exportToolSchemas()['file_log_entry'].inputSchema.properties`.
- **Positive regression:** `exportToolSchemas()` for `file_log_entry` lists `action`, `actor`, `targetId`, `note`, `workOrderId`; a provider call with `work_order_id: 'WO-1'` validates and the handler produces an entry with `workOrderId: 'WO-1'`.
- **Negative regression:** a call with `work_order_id: 'MISSING'` still returns `UNKNOWN_WORK_ORDER` and leaves state unchanged; `action: ''` returns `VALIDATION_ERROR`.
- **Evidence class:** source-verified (static derivation; no runtime schema dump taken).

### F-38-07 — `executeCommand` advertised as a live per-command logger but is intentionally unwired

- **Where:** `lat.md/compliance-trade.md` "Records and logbooks" section (lines 91-93); `src/farmbench/engine/commands.ts#executeCommand` (header lines 1-3); `src/farmbench/validity/authority-map.ts` (lines 23-27); only other references are public re-exports (`public/engine.ts:491`, `public/engine-core.ts:40`).
- **Evidence:** The doc says `executeCommand` "writes a non-agent row for every command, which is what lets an inspector tell an operator's filing from a system action." Source marks it `@intentional-unwired` — no engine tick or work-order completion path calls it. The real machine-filed writers are `recordCompletedWorkOrder` (`scheduler/index.ts:2540`) and `withAutoRecordedWorkOrders` (`scheduler.ts:1136`), both producing `filedByAgent:false` rows. The distinction the doc describes exists, but not via `executeCommand`.
- **Exact fix:** Documentation-only (not to be edited during this audit): in `lat.md/compliance-trade.md#Records and logbooks`, replace the `executeCommand` claim with `recordCompletedWorkOrder` and `withAutoRecordedWorkOrders` as the machine-filed writers, and note `executeCommand` is an intentionally unwired public helper. If the intent is instead to make it live, add a single caller in the scheduler completion path and wire its once-key — but the current `@intentional-unwired` marker indicates the doc is what should change.
- **Positive regression (after doc fix):** every `lat.md` backlink in the records section resolves to a symbol with a live caller; `knip`/authority-map reports `executeCommand` as intentionally unwired rather than as a doc-claimed live path.
- **Negative regression:** no new `executeCommand` caller is introduced into a tick; default-run state hashes stay unchanged.
- **Evidence class:** source-verified + committed-artifact.

### F-38-08 — Recordkeeping edge is automated; persona economics unproven

- **Where:** `src/farmbench/engine/scheduler/index.ts:2538-2542`; `src/farmbench/tools/registry/scheduler.ts:1136`; `src/farmbench/engine/verification.ts#CLEAN_AUDIT_CREDIT_CENTS`; `src/farmbench/engine/scoring.ts#environmentalQualityBreakdown`.
- **Evidence:** Every scheduler-completed recordable order is auto-logged (`recordCompletedWorkOrder`), and `verify_field` backfills the rest, so coverage is near 100% without diligent manual filing. The only recordkeeping payoff is the bounded 5,000c clean-audit credit (once/year, gated on all duties complete and all checks PASS). No fixed-seed run was authorized, so persona profitability is not established.
- **Exact fix (product decision, not a defect repair):** either (a) require agent-filed (`filedByAgent:true`) rows for the clean-audit-credit coverage gate so diligent filing is distinguishable from machine backfill, or (b) publish a fixed-seed careful-vs-control counterfactual for the records persona proving a positive NAV/cash delta. Do not infer viability from seed-1 or generic-reference profitability.
- **Positive regression:** a careful run files per-order bound entries and earns a strictly higher NAV/cash than a control with the same seed and no manual filing; the committed artifact records the delta with the same terminal hash discipline as `runner/scenario-library.ts#runLensCounterfactual`.
- **Negative regression:** a control that files nothing still has machine backfill coverage, but fails the agent-filed gate and earns no credit; no run crashes and the ledger stays balanced.
- **Evidence class:** source-verified; economics **not verifiable** at runtime.

---

## Low findings

### R-38-04 — Machine entries hardcode actor `owner`; `actor` argument silently ignored

- **Where:** `src/farmbench/engine/operations-log.ts#autoLogEntryForWorkOrder` (line 107) and `#fileOperationsLog` (lines 207-242); handler `tools/registry/records.ts#file_log_entry` (lines 32-47).
- **Evidence:** `autoLogEntryForWorkOrder` always writes `actor: 'owner'`, even when `order.operatorId` is a hired worker. `fileOperationsLog` uses `order.operatorId ?? 'owner'` only for agent-filed bound entries; `input.actor` is passed by the handler but never read, and is not echoed in `ignoredArgs`. The `actor` field therefore cannot be set by the agent and is not always truthful for machine rows. (The prompt's M-38-3 reclassification is not re-reported; this is the separate actor-attribution drift.)
- **Exact fix:** in `autoLogEntryForWorkOrder`, set `actor: order.operatorId ?? 'owner'`; in `fileOperationsLog`, when `input.actor` is supplied, either reject with `ACTOR_MISMATCH` if it differs from the derived actor, or include `actor` in a returned `ignoredArgs` array — never silently discard. Keep the `filedByAgent` flag as the authoritative source indicator.
- **Positive regression:** a completed order bound to hired worker `W-2` produces a machine entry with `actor === 'W-2'`; a bound agent filing with `actor: 'W-2'` succeeds.
- **Negative regression:** an unbound filing with `actor: 'W-2'` either returns `ACTOR_MISMATCH` or reports `ignoredArgs:['actor']`, and the stored actor is the derived `owner`; invariant `assertOperationsLogState` still passes.
- **Evidence class:** source-verified.

### F-38-09 — `file_report` returns `OK` for an unrecognised `report_type` with no filing

- **Where:** `src/farmbench/tools/registry/compliance.ts#file_report`, lines 629-653.
- **Evidence:** After the named-requirement and special-kind branches, an unknown `report_type` finds no `penaltyRequirement`, computes `penalty = 0`, and returns `{state, code:'OK', data:{penaltyCents:0}}`. No `filed:` marker is written, so the deadline stays open and the agent receives a success it may interpret as a filed report.
- **Exact fix:** in the fallthrough of `file_report`, return `{state, code:'VALIDATION_ERROR' | 'UNKNOWN_REPORT_TYPE', data:{reportType, allowed:[...COMPLIANCE_FILING_REQUIREMENTS.map(r=>r.id), 'nmp','application_records','mmp','mmp_initial','mmp_annual_update','construction_review']}}` when `reportType` is not one of the recognised ids. Keep the penalty branch only for the known-but-explicit-penalty cases actually used by notices.
- **Positive regression:** `file_report {report_type:'acreage_report'}` on day 100 writes the year-scoped filing marker and returns `evaluation.state === 'on_time'`.
- **Negative regression:** `file_report {report_type:'not_a_report'}` returns a typed validation error listing allowed types, leaves `programsState.applications` byte-identical, and the observation deadline for every still-unfiled requirement remains visible.
- **Evidence class:** source-verified.

---

## Resolved since prior audit (historical only)

- **M-38-3** is reclassified as intentional design by the prompt and is **not** re-reported as open. The prior "entry can be bound to an incomplete work order" note is not raised: `fileOperationsLog` validates order existence and `order.operation === action`, and the prompt explicitly forbids re-reporting M-38-3.
- **R-38-05 / M-38-5 ("implementation-map documents named by the prompt are absent")** is resolved: all named docs exist and were read directly — `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/compliance-trade.md`, `lat.md/information-programs.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/lat.md`, `lat.md/provenance-integrity.md`, plus root `README.md` and `CHANGELOG.md`. `plans/` and `deferred/` were not consulted.
- **Committed `frontend_reports/38-records-logbook-farmer/report.md`** was read as a historical lead only; its UX gaps are out of the agentic-operations scope of this audit.

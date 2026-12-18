# Stage 1 — Orientation

**Stage verdict: Partially functional.** Premises IDs, movement history, certificate ids and paging cursors are visible through live public reads. Active standstill clocks are only partially disclosed: the arrival standstill is in `get_observation`, but the `standstill_status` tool and sale-gate enabling hints report only disease quarantine, so bought-in quarantine, control-zone and material-vector gates are invisible before a move or sale.

## Public tools / actions and exact schemas

| Read | Registration | Schema / args | Handler | Evidence |
|---|---|---|---|---|
| `get_observation` | `src/farmbench/tools/registry/observe.ts#observeToolEntries` (name at line 316), phase `*`, provider-visible | generated read schema; `action` allowed by description | `src/farmbench/engine/observe.ts#buildObservation` | source-verified |
| `get_herd_status` | `src/farmbench/tools/registry/foundation.ts#foundationToolEntries` (order 130), phase `*`, declaration at lines 137-170 | hand-written schema: `herd_id`, `detail` enum `herd|cohort|individual`, `cursor` (min 0), `limit` (1..25, default 25); `additionalProperties` open in declaration | `herdStatus` (foundation.ts:304), `invokeE2` dispatch at :1062 | source-verified |
| `get_livestock_movements` | foundation.ts order 131, phase `*`, lines 172-178 | **no declared schema**; generated fallback admits `herdId/herd_id`, `cursor`, `limit`, `action` and common filters | foundation.ts:1108-1140 | source-verified |
| `manage_livestock action=standstill_status` (aliases `standstill`) | `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` order 81, domain `livestock`, phase `M/A/E`, `available: state.livestock.length > 0`, `prerequisite: 'livestock'` | generic action tool (no declared schema); action alias table `registry-livestock-followups.ts:1600-1604` | `standstillFollowup` (followups.ts:537-549) → `standstillStatus` | source-verified |
| `get_chain_audit` | foundation.ts order 132, domain `chains`, phase `*` | generated read schema | foundation.ts:1158-1160 → `chainAuditReport` | source-verified |

## Registration / availability predicates

- `TOOL_REGISTRY` is built once from `orderedTools` and sorted (`registry.ts#TOOL_REGISTRY`, :844-905); `TOOL_BY_NAME` throws on any duplicate name (:907-917). No duplicate registration of any movement read was found (source-verified).
- `providerVisibleTools()` filters `placeholder !== true && agentSafe !== false` (:962-970). Foundation reads are registered as live entries with real `invoke` handlers (`foundationToolEntries`, :1315-1340) — they are **not** placeholders despite the `PLACEHOLDER_TOOLS` constant name; the `NOT_IMPLEMENTED` branch is only an unknown-name fallback.
- `availableToolsForState` applies phase, `tool.available`, `tool.prerequisite` (`hasDomain`), and the `LIVESTOCK_ONLY_TOOLS` gate (registry.ts:1041-1087). `get_herd_status`, `get_livestock_movements` and `get_chain_audit` carry no `available`/`prerequisite`, so they are always reachable in any phase with any domain state.
- `validateToolArgs` normalizes snake/camel keys (`normalizeToolArgKeys`) then validates against `tool.validationInputSchema ?? tool.inputSchema` (`runner/tool-validation.ts:252-306`). For generated read tools this is `aliasExpandedSchema(inputSchema)`, so both spellings of published keys pass.

## Trace

- **Handler → engine → persisted state:** `invokeE2('get_livestock_movements')` calls `movementReport(herd)` and `movementPage(herd, cursor, limit)` (`livestock-movements.ts#movementPage`, :413-432). `movementPage` clamps cursor to `>=0` and limit to `1..200` (default 50), returns `movements`, `nextCursor`, `total`. Certificates in the response are page-local (`page.movements.map(m => m.certificateId)`), matching the design doc. `movementReport` (`livestock-movements.ts:788-804`) publishes `herdId`, `premisesId` (`defaultPremisesId`), `standstill` = `herd.disease?.quarantined === true`, full movement list and all certificate ids — but the tool uses only the paged fields for the wire response.
- **Observation:** `buildObservation` publishes per-herd `standstill: { daysRemaining, quarantined }` built in `observe-alerts.ts:4166-4169, 4314-4317` from `arrivalStandstill(herd.movements, ordinal)` (no `purchaseOnFile` argument) plus `disease.quarantined`. A `biosecurity:standstill:<herdId>` alert is emitted from `arrivalStandstill` at `observe-alerts.ts:3226`. Withdrawal clocks come from `herdWithdrawalClocks` (`observe-views.ts`). The herd detail projection (`herdDetailView`, `observe-views.ts:4042-4066`) copies `standstill` only when the source field exists, so observation truncation cannot invent a standstill.
- **Ledger / NAV:** reads mutate nothing; no posting (source-verified).
- **Invariants:** `assertStateInvariants` (`state/invariants.ts#assertStateInvariants`, :127) calls `assertLivestock` (:162) which bounds `herd.movements` to 256 rows and validates ids/head/date (`invariants-livestock.ts:339-380`) and `assertCareLedgers` (:208).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | One registry entry per name; phase `*`/`M/A/E`; provider-visible; duplicate index throws on collision |
| Reachable | Pass | No domain/cash/inventory prerequisite on reads; `availableToolsForState` admits them |
| Executed | Pass | Handlers call `movementPage`/`movementReport`/`chainAuditReport`/`standstillStatus` directly |
| Effective | Pass (partial) | Movement history/certs/cursors disclosed; `standstill` field is disease-only and omits arrival/bought-in/control-zone/material-vector gates |
| Observable & recoverable | Partial | Arrival clock visible in `get_observation`; `standstill_status` under-reports — see MV-F4 |
| Settled & durable | Pass | Read-only; state invariants bound the underlying records |
| Repeatable & economical | Pass | Paged reads are stable across rounds; no cost |

## Notes / linked findings

- MV-F4 (Medium): `standstillStatus` and the enabling hints for structural sale blocks point agents to a read-only status tool that reports `active:false` for arrival/bought-in/control-zone/material-vector gates.
- No Critical/High finding at this stage; the orientation reads themselves are live and correctly paged.

# 02 Filing

Question: does `file_log_entry` validate the entry, mint a unique daily
identity, bound retention, reject duplicates, and mark the entry as
agent-filed evidence?

## Public surface

| Field | Value |
|---|---|
| Tool / order / phase / domain | `file_log_entry`, order 99.1, phase `M/A/E`, domain `documents` |
| Registration | `src/farmbench/tools/registry/records.ts#recordsToolEntries` |
| Handler input schema | `schemaWithExtraArgs('file_log_entry','documents',{actionId,actor,note,targetId,target_id,workOrderId,work_order_id})` plus the generated fallback vocabulary (includes `action`, `fieldId`, `field_id`) |
| Engine symbol | `src/farmbench/engine/operations-log.ts#fileOperationsLog` |
| State write | `appendOperationsLogEntry` → `extendedSystems.operationsLog` |
| Invariant | `src/farmbench/engine/state/invariants-extra.ts#assertOperationsLogState` |

## Trace

1. **Exposed.** One registry entry; `providerVisibleTools` admits it; no
   `placeholder`/`agentSafe` shadow. The schema declares both camel and snake
   spellings read by the handler (`workOrderId`/`work_order_id`,
   `targetId`/`target_id`) plus `actionId`, `actor`, `note`, `action`, and the
   `fieldId` alias the handler also accepts.
2. **Reachable.** Phase `M/A/E`, no prerequisite, no state predicate.
3. **Executed.** `validateToolArgs` checks the closed schema; `normalizeToolArgKeys`
   aliases snake keys. `fileOperationsLog` then:
   - rejects an empty or >64-char `action` (`VALIDATION_ERROR`);
   - rejects a *recordable* action (`plant|spray|fertilize|harvest|till`)
     without a `workOrderId` (`NO_WORK_EVIDENCE`);
   - rejects an actor longer than 64 chars (`VALIDATION_ERROR`);
   - with a `workOrderId`: rejects unknown order (`UNKNOWN_WORK_ORDER`),
     mismatched operation (`WORK_ORDER_ACTION_MISMATCH`), non-complete order
     (`NO_WORK_EVIDENCE`), a `targetId` that disagrees with `order.fieldId`
     (`VALIDATION_ERROR`), and an `actor` that disagrees with
     `order.operatorId ?? 'owner'` (`VALIDATION_ERROR`);
   - rejects a second entry bound to the same `workOrderId` (`ALREADY_FILED`);
   - derives `boundActor` from the order's operator when bound (a caller label
     can agree, never override).
4. **Identity and retention.** Entry id is minted as
   `LOG-<yearIndex>-<day>-<suffix>` with `suffix = log.length + 1`, bumped until
   unused. `appendOperationsLogEntry` keeps the tail of
   `MAX_OPERATIONS_LOG_ENTRIES = 120`, dropping the oldest rows (no archive).
5. **Bounded note.** `note` is truncated to 200 chars on the entry, and
   `assertOperationsLogState` enforces `note.length <= 200`.
6. **Agent evidence.** `filedByAgent: true` for agent entries, `false` for
   machine-filed rows. Consumers of the flag:
   - `verification.ts#evaluatePracticeEvidence` — requires `filedByAgent === true`
     for ecosystem-credit practice evidence;
   - `observe-views.ts` ecosystem record `evidenceLogged` count — same gate.
   The operations-log check inside `evaluateVerificationCheck` does **not**
   read `filedByAgent`: it accepts any retained row bound to the work-order id
   (`loggedWorkOrderIdsFor`), so a machine-filed entry clears the record check
   exactly like an agent-filed one.
7. **Observation.** New entries change `operationsLogCoverage`/`recordsDue`
   immediately (reads are pure), so the next `get_records_status` or
   observation reflects them.

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed: single entry, schema parity | `recordsToolEntries`; `schemaWithExtraArgs`; fallback alias expansion | source-verified |
| Reachable: phase `M/A/E`, no prerequisite | `availableToolsForState` + `isToolAvailableInPhase` | source-verified |
| Executed: validation and rejection codes | `fileOperationsLog` branches | source-verified |
| Identity: pre-existing id collision loop | `operations-log.ts` suffix loop | source-verified |
| Retention: bounded to 120 | `appendOperationsLogEntry`; `MAX_OPERATIONS_LOG_ENTRIES`; invariant | source-verified |
| Duplicate handling | `ALREADY_FILED` on same `workOrderId`; unbound notes are not deduplicated | source-verified |
| Agent-filed evidence flag | `filedByAgent: true`; consumed only by ecosystem-credit evidence, not by `evaluateVerificationCheck` | source-verified |
| Runtime behaviour | not re-probed | — |

## Not established / friction

- Unbound (note-style) entries are never deduplicated and do not require a
  known `targetId`; a caller can file arbitrary non-recordable actions. This is
  consistent with a free-text log but means "duplicate handling" only exists
  for work-order-bound entries (source-verified).
- Bound entries cannot be edited or superseded; a mis-typed note on a bound
  order is permanent for that order (`ALREADY_FILED` blocks re-entry). This is
  a small recovery friction (Medium/low); no tool offers a correction path.

## Stage verdict

**Fully functional for the filing action itself** (exposed → reachable →
executed → durable). The persona-economic value of calling it is null because
the scheduler auto-files the same rows (see [03-gap-closure.md](03-gap-closure.md)).

---

**Post-remediation (2026-12-31):** `file_log_entry` now supplies the evidence verification actually consumes: the scheduler placeholder is bookkeeping only and a verification missing-record check requires the agent-filed bound row (F-38-7). The tool upgrades the placeholder in place.

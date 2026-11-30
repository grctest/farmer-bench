# Stage 3: chain audits (verification-ready, v6 re-run)

**Verdict:** Functional (source-only); structural note V-04. Audit control: seed 1 (recorded, not executed), `standard`, `standard`, 365 days / 1460 ticks; runtime not re-probed.

## Evidence matrix

| Gate | Public tool / symbol | Current source | Settlement / invariant | Evidence |
|---|---|---|---|---|
| Exposed | `record_chain_audit`, `get_chain_audit` | both in `tools/registry/foundation.ts` | phase M/A/E | source-verified |
| Executed | `recordChainAudit`, `chainAuditReport`, `loggedActionsFor` | `engine/chain-audit.ts:105,115` (`loggedActionsFor` imported at `:4`) | latest row per duty; missing/waived counts | source-verified |
| Effective | `status` enum | `complete|missing|waived` validated before mutation | bounded retention/eviction | source-verified |
| Recoverable | unknown duty id | rejected without mutating the audit seam | non-destructive | source-verified |

## Trace

`invokeTool` → `foundationToolEntries` → `recordChainAudit` persists a bounded evidence row keyed by chain/duty; `chainAuditReport` reads the latest row per duty and reports missing/waived counts with dates. `loggedActionsFor` (`engine/operations-log.ts`) supplies automatic evidence from completed work orders. Caller-supplied evidence strings are NOT bound to a work-order id, which is where V-01 enters this stage: a hand-typed action string can be counted as evidence. The read and write helpers are split within the same registry group (V-04, Low) — a documentation clarity issue, not a defect.

Finding links: [V-01](../findings-and-fixes.md#v-01--agent-filed-log-strings-can-satisfy-verification-record-checks), [V-04](../findings-and-fixes.md#v-04--chain-audit-read-and-write-are-split-across-helpers-in-one-registry-group).

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. **Partially functional** — still-open finding(s) V-01, V-04 map to this stage (see `findings-and-fixes.md`). Implementation context: New/relevant symbols: `src/farmbench/engine/delegation.ts#FOREMAN_CRITICAL_OVERRIDE_MIN_SCORE`, `src/farmbench/engine/reputation.ts#regulatorStandingView`.
Changed files: `src/farmbench/engine/delegation.ts`, `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/workforce.ts`, `src/farmbench/engine/observe-alerts.ts`. Historical stage analysis above is retained; no runtime probe was run.

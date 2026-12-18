# Stage 2 — Priority

**Question:** Does `liquidationPriority` order claims from state? The persona expects
"secured, FSA and unsecured claims"; the current documented behavior is an **asset-class**
liquidation order, which the prompt's post-remediation notes explicitly classify as
documented behavior, **not a defect**. It is therefore not re-reported as open.

## Evidence matrix

| Gate | Status | Evidence (class) | Exact symbol |
|---|---|---|---|
| Exposed | PASS | source-verified | `get_insolvency_status` publishes `liquidationOrder` — `finance.ts:1811` |
| Reachable | PASS | source-verified | only produced when `reason !== null` (`finance.ts:1797`) and in the harness manifest (`attempt.ts:636`) |
| Executed | PASS | source-verified | `terminalSettlementPayout` calls `insolvencyRecovery` once (scoring.ts 1719–1739), which sorts via `liquidationPriority` |
| Effective (from state, not caller) | PASS | source-verified | order derives from `Object.keys(recoveriesCents)` built from forced-liquidation NAV buckets, not from tool args |
| Observable & recoverable | PASS | source-verified | `liquidationOrder` array disclosed in status tool |
| Settled & durable | N/A — priority is a read/computation, not a posting | — | — |
| Repeatable & economical | PASS | source-verified | pure function; repeated reads cannot reorder or post twice |

**Stage verdict:** **Fully functional** at its documented (asset-class) meaning. Not a
finding.

## Complete trace

- **Public tool / action:** `get_insolvency_status` (`finance`, `get_insolvency_status`,
  phase `*`, `readOnly: true`, closed no-arg schema). `liquidationOrder` is a published
  field (`finance.ts:1811`); when solvent it is `[]` (`recovery?.liquidationOrder ?? []`,
  1797).
- **Registration & availability:** `financeToolEntries` order 36.5
  (`finance.ts:1775`); admitted via `isAgentAdmitted` / `providerVisibleTools`
  (`registry.ts:962–969`), phase `*` admitted by `availableToolsForState` (1054–1078).
- **Handler:** `finance.ts:1785–1819`; the `liquidationOrder` in its output comes from
  `settlement.insolvency.liquidationOrder` computed by `terminalSettlementPayout`.
- **Engine mutation:** none. `liquidationPriority` is pure.
- **Scheduler / Night caller:** none directly; reached via `terminalSettlementPayout`
  from the status tool and from `season/attempt.ts#terminalSettlementPosting`.
- **Persisted state & invariants:** `recoveriesCents` maps are assembled from
  `forcedLiquidationNav` buckets in `scoring.ts#terminalSettlementPayout` (1722–1738).
  `liquidationPriority` itself persists nothing. No invariant is priority-specific.
- **Observation / alert:** `liquidationOrder` published read-only; no alert produced
  by priority (alerts come from `forcedWindowDeadline`, `scoring.ts:1831`).
- **Ledger / NAV settlement:** priority feeds `insolvencyRecovery`; it does not post.
- **Exact source symbols:**
  - `src/farmbench/engine/fsa.ts#liquidationPriority` (212–224): order `cash:1,
    equipment:2, land:3, livestock:4, inventory:5`, unknown → `99`.
  - `src/farmbench/engine/fsa.ts#insolvencyRecovery` (257–286): `Object.keys(...).sort`
    by `liquidationPriority(left) - liquidationPriority(right)` (268–270).
  - `src/farmbench/engine/scoring.ts#terminalSettlementPayout` (1719–1739): builds the
    recovery map from liquidation NAV buckets (cash+margin, machinery+automation+
    sensors, land+water, livestock, inventory+growing crops+perennials+receivables+
    prepaid+coop equity+ecosystem credits).
  - `lat.md/information-programs.md#Insolvency and support` (lines 53–57) documents this
    asset-class order authoritatively.
- **Evidence class:** source-verified; runtime **not re-probed**.

## Scope note (resolved, not a finding)

The persona's wording "orders secured, FSA and unsecured claims from state" does not
match the implemented/documented asset-class order. The prompt's post-remediation note
states the asset-class order is documented behavior, not a defect, and the re-audit guard
forbids re-reporting it. Confirmed at current symbol owner `fsa.ts#liquidationPriority`
and `lat.md/information-programs.md#Insolvency and support`; no new finding raised. (See
`findings-and-fixes.md § Resolved since prior audit`.)

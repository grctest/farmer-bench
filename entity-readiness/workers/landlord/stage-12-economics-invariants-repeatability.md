# Stage 12 — Economics, invariants and repeatability

Persona question: can a fixed-seed 365-day run reconcile rent/clawbacks/crop-share/standing through ledger+scoring+invariants, and does a second cycle work?

## Evidence matrix

| Claim | Evidence | Class | Result |
|---|---|---|---|
| Single-posting settlement | `postLedgerEntry` (`ledger.ts:132-191`) requires balanced entries + safe integers; `assertLedgerBalanced` (`:214`) | source-verified | Pass |
| NAV reconciliation | `scoreFarmRun` (`scoring.ts:500-620`), `reconcileNavBreakdown`/`assertNavBreakdownReconciles` (`:567,612`) | source-verified | Pass |
| Lease rent audited once | `contractedLeaseRentCents` (`scoring.ts:984-1010`) excluded from liabilities to avoid double count | source-verified | Pass |
| Invariant hub coverage | `invariants.ts:789-844` asserts uniqueness for 12 collections; **no lease collection** | source-verified | **Fail → LAND-11** |
| Standing effects priced | `environmentalQualityBreakdown` (`scoring.ts:366-435`) prices neighbour standing only | source-verified | **Fail → LAND-02** |
| Second lease cycle / cross-year durability | Renewal writes `noticeYearIndex/renewalYearIndex` (`lease-engine.ts:1207-1215`); no duplication because records are rewritten, not appended | source-verified | Pass |
| Fixed-seed terminal state without harness faults | Not re-probed (no dispatcher probe authorized); only structural reasoning | not re-probed | **Not verifiable** |

## Full trace

- **Public tool/action + exact schema** — full public chain: `TOOL_REGISTRY` (`registry.ts:380`) → `providerVisibleTools` (`:520`) / `exportToolSchemas` (`:586`) → `availableToolsForState` (`:498`) → `validateToolArgs` (`tool-validation.ts:39`) / `normalizeToolArgKeys` (`registry-types.ts:276`) → `invokeTool` (`dispatcher.ts:798`) → handlers → engine mutations → Night systems (`finance-system.ts:94`) → observation (`observe.ts`) → `scoreFarmRun` (`scoring.ts`) → `assertStateInvariants` (`invariants.ts`).
- **Registration/availability predicate** — one registry entry per tool; name uniqueness at `registry.ts:432-441`; landlord tools have no hidden-state prerequisites.
- **Handler** — see stages 1–11.
- **Engine mutation** — all landlord mutations go through state seams; no direct cash writes outside ledger-derived `accountBalanceCents`.
- **Scheduler/Night caller** — fixed order at `finance-system.ts:112-142`; `assertStateInvariants` runs on validated ticks/persisted reads (`code-quality-improvements.md:11`).
- **Persisted state + invariants** — missing lease-id/field-uniqueness assertion is the structural gap.
- **Observation/alert** — `buildObservation` + notices.
- **Ledger/NAV settlement** — balanced postings; no landlord standing bucket in NAV.
- **Exact source symbols** — as in matrix; source-verified except runtime row.

## Gates

| Gate | Verdict | Note |
|---|---|---|
| Exposed | Pass | — |
| Reachable | Pass | — |
| Executed | Pass | Night systems wired |
| Effective | **Partial** | Standing not priced; no lease invariant |
| Observable+recoverable | Pass | — |
| Settled+durable | **Partial** | Ledger durable; invariant coverage incomplete |
| Repeatable+economical | **Not verifiable** | No runtime probe; source-only |

**Stage verdict: Partially functional (technical); economic viability not verifiable from source alone.**

# Stage 1 — Feedstock gate (`buildDigester`)

**Verdict: fully functional** (exposed, reachable, executed, effective, observable, settled/durable, repeatable as a single build).

## Complete trace

| Gate | Current reality | Exact source symbol | Evidence class |
|------|-----------------|---------------------|----------------|
| Public tool / action | `build_digester`, domain `markets`, action `build_digester`, phase `M/A/E`, no handler args. Description: "Build an on-farm anaerobic digester once the herd is large enough to feed it; the structure carries NAV value." | `src/farmbench/tools/registry/diversification.ts:325-345` (`diversificationToolEntries`) | source-verified |
| Schema | Generated closed schema; no required args; alias table has no digester-specific key. `exportToolSchemas` projects the admitted tool once. | `src/farmbench/tools/registry.ts:844-905`, `:1157-1200`; `diversification.ts:325-345` | source-verified |
| Registration / availability | Single registry entry; `TOOL_BY_NAME` throws on duplicate names; `providerVisibleTools()` admits it (no `placeholder`/`agentSafe` flag); `availableToolsForState` returns it in all `M/A/E` phases with no hidden `available`/`prerequisite` predicate. No shadow registration. | `registry.ts:844-917`, `:962-970`, `:1037-1088` | source-verified |
| Dispatcher admission | `invokeToolCore` checks round budget, JSON/size, canonical failure key, tool admission, phase (`PHASE_NOT_ALLOWED` otherwise) and closed-schema validation before the handler. | `src/farmbench/runner/dispatcher.ts:1084-1203`; `tool-validation.ts:252` | source-verified |
| Handler | Invokes `buildDigester(state, state.clock)`; forwards `result.code` and `result.data` unchanged. | `diversification.ts:331-344` | source-verified |
| Engine mutation / gates | `head = Σ herd.head`; refuse `SCALE_NOT_MET` if `head < DIGESTER_MIN_HEAD` (100) with `requiredHead`, `currentHead`, `navDeltaCents`, `enablingTool: 'buy_livestock'`; refuse `PRECONDITION_FAILED` if `!powerAvailable` with `buy_automation`/`refuel_generator`; refuse `ALREADY_BUILT` if any digester exists; refuse `INSUFFICIENT_FUNDS` if cash < 2,000,000c. | `src/farmbench/engine/diversified-enterprises.ts:1123-1166`; constants `:260`, `:286`, `:287`; `power-system.ts:233` | source-verified |
| Id / capital once-key | `id = nextDiversifiedAssetId('DIGESTER', year, digesters)` = `DIGESTER-<year>-1` from an empty collection. Replay guard on `digester-capital:${diversifiedLifecycleKey}` and `decommission-book:${...}`; `diversifiedLifecycleKey = id:installYear-installDay:capitalCents`. Capital posts `equipment` debit / `cash` credit 2,000,000c once; decommission liability posts `losses` debit / `accounts_payable` credit 200,000c once. | `diversified-enterprises.ts:491-542`, `:1178-1214` | source-verified |
| Persisted state | Structure `{ id, name 'Anaerobic digester', capacity=head, capacityUnit 'head', condition 100, resaleValueCents=1,200,000 }` plus `extendedSystems.diversified.digesters[]`; `finance.cashCents` from ledger. | `diversified-enterprises.ts:1215-1240` | source-verified |
| Scheduler / Night caller | None for build: it is an explicit synchronous tool action. This is consistent with the design docs (`lat.md/enterprise-economics.md` "Diversified enterprises"); no Night auto-build is advertised. | `diversified-enterprises.ts` (only caller `diversification.ts:332`) | source-verified |
| Observation / alert | `get_enterprise_status` publishes `digesterStatus`: `installed`, `digesterId`, `herdHead`, `requiredHead=100`, `headShortfall`, `gateMet`, `flatRevenue`, `annualRevenueCents`, `decommissionLiabilityCents`, `condition`, `settlementDueDay`, `lastSettledYearIndex`, `digestateLots`, `enablingTool`. `profit-opportunities.ts` lists a `digester` lever with prerequisite tool `build_digester`. | `diversification.ts:505-543`; `profit-opportunities.ts:209-213` | source-verified |
| Ledger / NAV | Build is cash-neutral to NAV except the 200,000c decommission liability: equipment asset +2,000,000, cash −2,000,000, payable liability +200,000, losses −200,000. `computeNav` prices the structure through `structureNavBasisCents` (resale basis) and the payable through `outstandingObligationsCents`. | `diversified-enterprises.ts:1187-1214`; `scoring.ts:431-437`, `:790-796`, `:836-837` | source-verified |
| Invariants | Dispatcher calls `assertStateInvariants(nextState)` after every mutating tool; structure id uniqueness, money finiteness and ledger/cash reconciliation are checked. | `dispatcher.ts:1618-1638`; `state/invariants.ts:127-132`, `:1357-1377`, `:247-251` | source-verified |
| Recovery / refusal codes | `SCALE_NOT_MET`, `PRECONDITION_FAILED(power_unavailable)`, `ALREADY_BUILT`, `INSUFFICIENT_FUNDS`, all state-preserving (handler returns original `state` on failure). | `diversified-enterprises.ts:1128-1166`; `diversification.ts:339-344` | source-verified |

## Evidence matrix

| Claim | Verdict | Evidence |
|-------|---------|----------|
| Exactly one registry entry, correct phase/domain, provider-visible | Pass | `registry.ts:908-917` uniqueness throw; `diversification.ts:325-328`; `providerVisibleTools` `:968-970` |
| Schema admits the action and aliases | Pass (no args required) | `diversification.ts:331`; `registry.ts:844-905` |
| Reachable without hidden state | Pass (all gates are state-derived and disclosed) | `diversified-enterprises.ts:1127-1166`; `diversification.ts:519-542` |
| Unique id, capital posted once | Pass for a single build | `diversified-enterprises.ts:491-542`, `:1178-1196` |
| Observable and recoverable | Pass | `get_enterprise_status` digester status; `SCALE_NOT_MET` names `buy_livestock` |
| Settled and durable | Pass | ledger once keys + `computeNav` structure/obligation buckets |
| Repeatable | Pass for one build; see Stage 6 for retire/rebuild caveat | `diversified-enterprises.ts:1152-1154` |

## Resolved since prior audit

- `DIGESTER_MIN_HEAD` gate, single-digester rule (`current.digesters.length > 0` → `ALREADY_BUILT`), one-time capital and decommission booking behind ledger once keys are live in current source (`diversified-enterprises.ts:1128-1196`). The prompt's "Current implementation notes" mark these resolved; confirmed, not re-reported as open.
- New in current source: an additional `powerAvailable` prerequisite (`diversified-enterprises.ts:1140-1150`) with explicit enabling tools. Historical lead did not mention it; it is a reachable, disclosed gate, not a defect.

## Findings

No open finding originates in Stage 1. See [findings-and-fixes.md](findings-and-fixes.md) F-02 (id reuse on retire/rebuild) which manifests at Stage 6.

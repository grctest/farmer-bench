# Verification — invariant-violation probe

## Method

Source-first audit of the current checkout. Read the non-test `lat.md` design docs (with emphasis
on `simulation.md`, `invariants.md`, `state-model.md`, `state-seams.md`, `finance.md`,
`scheduler.md`, `machinery-labor.md`, `environmental-systems.md`, `compliance-trade.md`,
`livestock.md`, `livestock-systems.md`, `error-model.md`, `tools.md`, `core-primitives.md`,
`design-decisions.md`, `architecture.md`, `land-water.md`, `community-welfare.md`,
`nutrient-herd-detail.md`) plus root `README.md`. No `plans/`, `deferred/`, `lat.md/tests/**` or
`lat.md/.cache/**` docs were consulted.

Then verified intent against source: the hub and every listed delegate, org hierarchy, coverage
invariants, ledger, active domains, facade/tick/dispatcher, money and units, fallback warnings and
tool codes. Findings were derived from current source, not from the prior report.

## Source evidence (highlights)

| Claim | Evidence |
|---|---|
| Single hub, fixed order, no repair | `engine/state/invariants.ts#assertStateInvariants:127-240` |
| Hub on every tick | `engine/scheduler/index.ts#runScheduler:1578` + `#createSchedulerSystem:2282,2528` |
| Hub night-only policy exists but is bypassed by scheduler | `engine/facade.ts#endPhase:329-342`; `engine/tick.ts#runTick:105-118`; `lat.md/simulation.md#Tick ordering` |
| Cheap tier always runs | `engine/state/invariants.ts#assertSummaryInvariants:243-273` |
| Org hierarchy guards | `engine/delegation.ts#assertOrgHierarchy:145-226`; `invariants-extra.ts#assertDelegationState:680` |
| Coverage guards + RLE caps | `engine/scheduler/work-orders.ts#assertCoverageInvariants:1455-1526`, `#advanceWorkOrder:1146-1329`, caps `:896,899` |
| Production fallback disclosure | `engine/scheduler/index.ts:1116-1131`; `work-orders.ts#workOrderCoverageNote:1426`; `observe-views.ts:2077-2082` |
| Ledger balance | `engine/ledger.ts#assertLedgerBalanced:438-514`, `#postLedgerEntry:150-229` |
| Domain guard + plain Error | `engine/active-domains.ts#assertDomainCapabilities:155-163` |
| Dispatcher rejection boundary | `runner/dispatcher.ts:1555-1574,1618-1640,1695` |
| Batch has no rollback | `runner/dispatcher.ts#invokeBatch:1799-1858`; `runner/session-snapshot.ts#restoreSessionMutable:102` |
| Persisted-read validation | `persistence/snapshot-storage.ts#parseSnapshotRow:354` |
| In-memory snapshot skips hub | `engine/facade.ts#snapshot:431-439` |
| Error classification | `tools/tool-codes.ts#classifyToolError:1017-1030` |

## Not probed (operator constraint)

- **No tests or test commands** (`bun test`, harnesses, CI checks) were run.
- **No fixed-seed dispatcher probe** was run; the brief's "Use a fixed seed (for example `--seed 1`)"
  was noted but runtime behaviour was not re-probed. All findings rest on static file/symbol
  evidence.
- **No live model provider / LLM API** was invoked.
- No source, test, catalog, config or `lat.md` file was modified; only this report folder was written.
- Consequently, exact thrown messages are quoted from source throw sites; they were not observed
  in an executed run this session.

## Scope decisions

- Farming operations and system functionality are in scope; the farmer's home life and post-death
  succession planning were not examined, per the scope guardrails.
- No invariant was loosened or removed to make a hypothetical call succeed; a documented
  over-capacity herd is priced rather than rejected by design, and that is recorded, "fixed".

## Resolved since prior audit

The prior report in this folder was treated as a historical lead only. Re-checking current source:

1. **Coverage fallback note sink — resolved.** The historical concern (the source comment at
   `engine/scheduler/index.ts:1116-1118` states that previously "only tests passed the `onNote`
   sink") is fixed in current source: the production `runScheduler` now supplies a sink that pushes
   a `WORK_ORDER_MASK_FALLBACK` effect (`:1124-1130`), `maskDetail` is persisted, and
   `workOrderCoverageNote`/`observe-views` expose the simplified/unavailable map state to agents.
   This conforms to the prompt's "logged legacy fallback, not silent corruption". The earlier
   informational finding I-4 is retained only as a design record, not as a defect.
2. **Prior I-1 — not resolved.** `assertStateInvariants(next)` still runs unconditionally inside
   `runScheduler` (`engine/scheduler/index.ts:1578`) on every phase tick.
3. **Prior I-2 — not resolved.** `assertDomainCapabilities` still throws a plain `Error`
   (`engine/active-domains.ts:158`).
4. **Prior I-3 — still an accurate informational distinction.** `facade.ts#snapshot` (`:431-439`)
   computes hash and NAV only; persisted reads validate at `snapshot-storage.ts#parseSnapshotRow:354`.
5. **Prior "no batch-level rollback" lead — resolved as documentation, not a defect.** Current
   `lat.md/tools.md#Dispatcher sessions` explicitly states per-call atomicity and no batch rollback;
   source agrees. Not re-reported as a finding.
6. **Prior "canonical NOT_FOUND" lead — resolved as documentation.** `tool-codes.ts#canonicalToolCode:980-985`
   normalises the legacy alias while the dispatcher intentionally leaves legacy codes on the wire.

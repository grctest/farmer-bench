# Verification — field verification inspector

## Audit context

- Fixed seed recorded for evidence: `farmbench-audit-field-verification-inspector-01` (label only).
- Ruleset: `standard` · Opening scenario: `standard` canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`, `buildStartingState` in `src/farmbench/engine/scenario.ts`; one layer herd `H-001`, `apiary: []`). · Horizon: 365 days / 1,460 ticks.
- **Runtime behavior was not re-probed.** No fixed-seed dispatcher probe, no test command, no live model provider. All conclusions are **source-verified** static readings of the current tree; committed artifacts are not treated as proof of today's behavior.

## Prompt citation resolution (current tree)

| Prompt anchor | Resolved symbol (source-verified) |
|---|---|
| `engine/verification.ts#evaluateVerificationCheck` | Present, exported, `verification.ts:259-583`; all eight kinds handled by `ts-pattern` match at `:313-577`. |
| `tools/registry.ts#exportToolSchemas` | Present, exported, `registry.ts:1157+`; projects `providerVisibleTools()` (`:968-970`). |
| `engine/verification.ts#cleanAuditCreditCents` | Present, exported, `verification.ts:911-913`; returns `CLEAN_AUDIT_CREDIT_CENTS` (5,000, `:686`) only when `verificationFieldsFor(...).auditReady`. |
| `engine/observe.ts#buildObservation` | Present; grep confirms **no** verification slice (basis for VER-M2). |
| `engine/tick.ts#runTick` | Present; no verification-specific write — outcomes persist by immutable state spread. |
| `engine/ledger.ts#postLedgerEntry` | Called by `recordVerificationOutcome` (`verification.ts:805-817`) and the downstream correction paths (`scheduler.ts:1031-1047, 1082-1098`). |
| `engine/scoring.ts#scoreFarmRun` | Present; credit reaches NAV through cash; `environmentalQualityBreakdown` zeroes the book bucket once settled (`scoring.ts:689-707`); `stewardshipSignals` exposes the gate (`scoring.ts:1210-1239`). |
| `engine/state/invariants.ts#assertStateInvariants` | Calls `assertVerificationState` (`invariants.ts:160`), defined at `invariants-extra.ts:2185-2224`. |

## Registration and schema evidence

- `TOOL_REGISTRY` built once from ordered domain entries and sorted (`registry.ts:844-905`); `TOOL_BY_NAME` throws on a duplicate name at module load (`registry.ts:908-917`). `verify_field` appears once (`tools/registry/scheduler.ts:620`) and `verify_ecosystem_credits` once (`tools/registry/advanced-systems.ts:2198`, included via `advancedSystemsToolEntries` at `:3098`). No shadow registration found.
- `verify_field` hand-written schema admits all eight `VERIFY_CHECK_KINDS` (`foundation-seams.ts:60-69`) through three aliases `checkKind`/`check_kind`/`check` (`scheduler.ts:631-641`). Phase `M/A/E`, domain `scheduler`, no `available`/`prerequisite` gate, so `availableToolsForState` exposes it in each interactive phase (`registry.ts:1054-1088`). `verify_ecosystem_credits` is phase `*`, domain `ecosystem_markets`, required `recordId` (`advanced-systems.ts:2204-2215`).
- `exportToolSchemas` exports both via `providerVisibleTools()`; neither is a placeholder.

## End-to-end trace actually established

`verify_field` → requires an existing `complete` prior work order (`scheduler.ts:669-683`) → idempotency key `(workOrderId, checkKind, yearIndex, day)` via `verificationOutcomeFor` (`scheduler.ts:723-740`; `verification.ts:689-713`) → `verificationResourcesForOrder` + `verificationEvidenceForState` persist state-derived machine, skill, calibration and readings (`verification.ts:166-251`) → `evaluateVerificationCheck` compares effect data to `COMBINE_BOUNDS`/`SPRAYER_BOUNDS`, planter setup/skill, ration and moisture (`verification.ts:259-583`) → priced downstream effects and notices (`scheduler.ts:956-1135`) → `recordVerificationOutcome` persists the outcome and attempts the once-only credit posting (`scheduler.ts:1137-1143`; `verification.ts:752-838`) → `verificationFieldsFor`/`cleanAuditCreditCents` gate reads (`verification.ts:841-913`) → `get_verification_status` read tool (`records.ts:79-116`) → invariant (`invariants-extra.ts:2185-2224`) → scoring (`scoring.ts:689-707, 1210-1239`).

`verify_ecosystem_credits` → enrolled/pending/verified record + catalog program → `verifyEcosystemCreditsFromState` → `ecosystemEvidenceValid` requires each supplied action to match a real `filedByAgent` operations-log row on the same field (`ecosystem-markets.ts:237-263`), and `ecosystemFieldPracticeEligible` re-derives required practice actions from persisted log state (`ecosystem-markets.ts:279-312`, using `evaluatePracticeEvidence` in `verification.ts:599-626`) → one-year settlement once key (`ecosystem-markets.ts:704-715`). A claim with no filed evidence is rejected with `invalid_evidence` / `no_filed_practice`.

## Not run / not proven

- No `bun test`, full check chain, CI check, live model provider, or dispatcher probe.
- No claim of a successful runtime dispatch, a reachable 5,000¢ cash posting in a played season, or entity profitability. The credit is shown by source arithmetic to be unreachable (VER-C1); that is a source-derived impossibility, not a runtime observation.
- Committed golden/reference artifacts were not consulted as behavioral proof.

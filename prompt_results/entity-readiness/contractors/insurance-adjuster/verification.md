# Verification — insurance adjuster

## Audit protocol compliance

| Requirement | Status | Evidence |
|---|---|---|
| Read all non-test `lat.md/*.md` plus root `README.md` and `CHANGELOG.md` | done by direct read / targeted `lat` lookup | current-map docs (`agent-readiness`, `remediation-state`, `code-quality-improvements`, `tool-catalog`, `tool-plumbing`, `tools`, `navigation`) plus domain docs (`finance`, `finance-night`, `compliance-trade`, `validity-evidence`, `events-markets`, `weather`, `catalog-loaders`, `providers`, `tool-domains`, `scheduler`, `scoring`, `invariants`, `information-programs`, `enterprise-economics`, `error-model`, `plan-prompts`, `design-decisions`, `glossary`, `simulation`, `state-model`, `testing`, `v6-remediation`) |
| Status from current map only; not `plans/` or `deferred/` | complied | no plans/deferred status used |
| Source-first: findings formed from current `src/` before prior audits | complied | no prior entity-audit folder consulted; prior `lat.md` audit pages used only as historical labels |
| Fixed seed / ruleset / opening scenario / horizon recorded | **not established** | no dispatcher run executed; `standard` ruleset is the documented default (`README.md:11-14`); committed reference is a scripted-driver artifact, not this entity's evidence |
| No `bun test`, full check chain, or live provider | complied | none run |
| Dispatcher probes | **not authorized — runtime not re-probed** | all runtime claims marked absent |
| Output confined to `entity-readiness/contractors/insurance-adjuster/` | complied | no source, test, catalog, config, `lat.md/`, or sibling-folder writes |

## Evidence-label ledger

| Label | Used for |
|---|---|
| `source-verified` | every finding and every implementation claim in the stage documents; all source arithmetic (e.g. IA-14's 77,900¢ indemnity) |
| `committed-artifact` | `docs/reference/scripted-year-baseline.json`, its seed profit flags, and `lat.md/validity-evidence.md` prose; these are dated evidence, not proof of today's source behaviour |
| `historical` | prior audit/remediation summaries in `lat.md/agent-readiness.md` and `CHANGELOG.md` cited only to explain provenance of defect classes |
| `runtime-probed` | **none** — no dispatcher or model-provider execution was performed |

Every claim of runtime success is therefore absent; economic viability is reported as **Not verifiable**.

## Trace coverage matrix

| Required trace link | Covered | Exact anchor |
|---|---|---|
| `TOOL_REGISTRY` | yes | `tools/registry.ts#TOOL_REGISTRY:380-429` |
| `providerVisibleTools` / `exportToolSchemas` | yes | `tools/registry.ts:520-522`, `:586-645` |
| `availableToolsForState` / phase predicate | yes | `tools/registry.ts:498-517`; `tools/registry-types.ts:118-126` |
| `validateToolArgs` / `normalizeToolArgKeys` | yes | `runner/tool-validation.ts:39-71`; `tools/registry-types.ts:276-317` |
| `invokeTool` (idempotency, phase gate, errors) | yes | `runner/dispatcher.ts:775-793,798-868,1015-1035,1156-1179,1384-1407` |
| Handler → engine mutation | yes | all eight handlers in `tools/registry/insurance.ts:67-876`; engine helpers in `insurance-engine.ts` and `non-crop-insurance.ts` |
| Scheduler / Night caller | yes | `engine/finance-system.ts:116,118`; `engine/finance/lending-night.ts:101-102`; `engine/tick.ts:26-43,80-106`; `engine/scheduler/index.ts` has no insurance work order |
| Observation / alert | yes | `engine/observe.ts#buildObservation:1669`; `engine/observe-alerts.ts#namedDeadlines:347-424`, `#NOTICE_TOOL_BY_CODE:1495-1547`; `engine/observe-views.ts:2180-2229`; `tools/registry/observe.ts:1052-1107` |
| Ledger / NAV settlement | yes | `engine/ledger.ts#postLedgerEntry:132-191`, `#accountBalanceCents:194-211`; `engine/scoring.ts#scoreFarmRun:813`, raw sums `:488`, `assembleNav:542-617` |
| Invariants | yes | `engine/state/invariants.ts#assertStateInvariants:89-149`, `#assertUniqueIds:789-844`, `#assertLedger:697-711` |
| Caller search for named helpers | yes | `INSURANCE_CLAIM_DENIED` has no writer; `settleDuePreventedPlanting`/`settleDueNonCropPremiums` have live Night callers; `programDocFiledKey` written by `close_program_documents`; no named adjuster symbol found |
| Duplicate registration | yes | name uniqueness thrown at `tools/registry.ts:435-437`; all eight names appear once in `src/` |
| Caller-controlled economics | yes | price/amount overrides ignored at `insurance.ts:109-114,440-446,601-612`; gaps recorded as IA-11/IA-13 |
| Units / integers / ID uniqueness | yes | whole-cent guards at `insurance-engine.ts:243-250`, `non-crop-insurance.ts:268-295`; duplicate-id findings IA-01/IA-02 |
| Phase / horizon / tick persistence | yes | M/A/E phases; night non-interactive; `settledYear` year guard; renewal gaps IA-16 |

## Gate roll-up (stage → weakest gate)

| Stage | Weakest gate | Reason |
|---|---|---|
| 1 | Observable and recoverable | no counterparty identity |
| 2 | Settled and durable | duplicate payout/notice paths |
| 3 | Observable and recoverable | deadlines invisible before enrollment; stale prose |
| 4 | Effective | backdatable notice window (IA-13) |
| 5 | Settled and durable | no claim dedup/expiry |
| 6 | Effective | indemnity without a covered event (IA-14) |
| 7 | Executed / Effective | appeal unreachable; four outcomes not tool-reachable |
| 8 | Settled and durable | duplicate ids, unplanted payout |
| 9 | none failing in scope | cross-domain isolation holds |
| 10 | Settled and durable | repeated PP/non-crop payouts |
| 11 | Effective (N/A) | explicitly standing-neutral |
| 12 | Repeatable and economical | no runtime; renewal semantics absent |
| 13 | Settled and durable | invariant crash on duplicate notice ids |

## Overall disposition

- **Overall:** Partially functional.
- **Technical support:** Partially functional — enrollment, notice, PP scheduling and several settlement paths are live; appeal is dead in-season and repeated filing can crash the invariant hub.
- **Economic viability:** Not verifiable — no fixed-seed run; source arithmetic shows real payout magnitudes but they are dominated by mint paths (IA-02/03/13/14), and a single seed or the scripted reference cannot establish this entity's profitability.

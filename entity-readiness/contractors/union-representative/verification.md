# Verification — union representative audit

## Method and persona

This was a **source-only** audit. I formed findings from the current `src/`
tree before consulting any prior audit, and used prior audits only to preserve
IDs/probes (labeled `historical`). No dispatcher probe, `bun test`, full check
chain, or live provider was executed. No runtime success is claimed anywhere in
this folder.

| Parameter | Recorded value |
|---|---|
| Seed | `1` (fixed; source-level date/RNG reasoning only) |
| Ruleset | `standard` |
| Opening scenario | `CANONICAL_OPENING_ID` (canonical standard opening) |
| Horizon | 365 days / 4 phases per day / 1460 ticks |
| Runtime re-probe | **Not authorized — not performed** |

## Documents read (contract §1)

Read all non-test Markdown directly under `lat.md/` (excluding `lat.md/tests/**`
and `lat.md/.cache/**`) plus root `README.md` and `CHANGELOG.md`. Focused docs:
`providers.md`, `machinery-labor.md`, `finance.md`, `finance-night.md`,
`information-programs.md`, `season-workflows.md`, `scheduler.md`, `scoring.md`,
`tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`,
`navigation.md`, and the current-map set `agent-readiness.md`,
`remediation-state.md`, `code-quality-improvements.md`.

Notes: `lat.md/workers.md` referenced by the prompt does not exist; labour
capacity is documented in `lat.md/machinery-labor.md`. `lat.md/runtime-internals.md`
referenced in the graph index does not exist. Neither absence affects the union-rep
trace. `plans/` and `deferred/` were not used to establish status.

## Source files inspected (exact symbols)

- `src/farmbench/engine/consultation.ts`: `SPECIALISTS`, `SpecialistId`,
  `isSpecialistId`, `MAX_CONSULTATIONS`, `MAX_CONSULTS_PER_SPECIALIST`,
  `MIN_BRIEF_CHARS`, `CONSULT_TOPICS`, `SPECIALIST_TOPICS`, `CONSULT_SUGGESTIONS`,
  `ConsultationRecord`, `ConsultationState`, `consultationsFor`,
  `withConsultations`, `requestConsultation`, `advanceConsultationNight`,
  `consultationAlerts`.
- `src/farmbench/tools/registry/consultation.ts`: `consultationToolEntries`
  (single `manage_consultation` tool; `request`/`status` actions).
- `src/farmbench/tools/registry.ts`: `TOOL_REGISTRY`, `TOOL_BY_NAME`, `findTool`,
  `toolsForPhase`, `availableToolsForState`, `providerVisibleTools`,
  `exportToolSchemas`, `REQUIRED_TOOL_ARGS`, `PLACEHOLDER_TOOL_NAMES`.
- `src/farmbench/tools/registry-types.ts`: `isToolAvailableInPhase`,
  `stringArgAny`, `TOOL_ARG_ALIASES`, `normalizeToolArgKeys`.
- `src/farmbench/runner/dispatcher.ts`: `createSession`, `invokeTool`,
  `invokeToolInternal`, `invokeToolCore`, `idempotencyKey`, night guard,
  `validateToolArgs` call site, handler invocation via `normalizeToolArgKeys`.
- `src/farmbench/runner/tool-validation.ts`: `validateToolArgs`, `hasValidArgShape`.
- `src/farmbench/tools/input-schema-fallbacks.ts` and `.json`:
  `TOOL_ARG_KEYS_BY_NAME`, `ALL_TOOL_ARG_KEYS`, `COMMON_TOOL_ARG_KEYS`,
  `fallbackArgKeysFor`, `tools.manage_consultation` keys
  (`action`, `specialistId`/`specialist_id`, `topic`/`subject`, `brief`/`question`).
- `src/farmbench/engine/finance-system.ts`: `createFinanceSystem` Night composer,
  `advanceConsultationNight` call at line 139.
- `src/farmbench/engine/tick.ts`: `runTick`, `assertSameSystemSet`,
  `validateSystemOrder`.
- `src/farmbench/engine/info-state.ts`: `infoDate`, `addInfoDays`,
  `compareInfoDates`.
- `src/farmbench/engine/ledger.ts`: `CHART_OF_ACCOUNTS`, `postLedgerEntry`,
  `accountBalanceCents`.
- `src/farmbench/engine/scoring.ts`: `computeNav`, `navCore`, `navAssetTotalCents`,
  `scoreFarmRun`.
- `src/farmbench/engine/observe.ts` / `observe-views.ts`: `buildObservation` →
  `buildObservationTail` → `consultationAlerts`.
- `src/farmbench/engine/state/invariants.ts` / `invariants-extra.ts`:
  `assertStateInvariants`, `assertConsultationState`.
- `src/farmbench/engine/letters.ts` and `src/farmbench/tools/registry/letters.ts`:
  `LETTER_TEMPLATES.union_notice`, `letterDispatchRequest`, `routeLetter`,
  `letterDispatcher`.
- `src/farmbench/tools/registry/field-work-resistance.ts`: the only
  consultation-advice consumer (crop/agronomist filter).

## Caller/rollback/duplicate/schema checks performed

- **Registration uniqueness:** `consultationToolEntries` spread once
  (`registry.ts:130`); `TOOL_BY_NAME` throws on duplicate names (`:432-441`);
  no placeholder/shadow registration for consultations.
- **Advice consumers:** repo-wide scan of `consultationsFor`, `.suggestion`,
  `.confidence` confirmed exactly one production consumer, scoped to
  `topic==='crop' && specialistId==='agronomist'`
  (`field-work-resistance.ts:127-153`). No labour consumer.
- **Caller-controlled economics:** the `request` handler reads no numeric
  argument; the fee comes from `SPECIALISTS[id].costCents` and the arrival day
  from the authoritative clock + `lagDays`. No caller-supplied ready day, fee,
  account or amount reaches `requestConsultation`.
- **Units/integers:** `addInfoDays` uses integer absolute days with a 365-day
  wrap (`info-state.ts:196-205`); day fields are bounded to 1..365 by
  `assertConsultationState` (`invariants-extra.ts:1027-1030`); money is integer
  cents with safe-integer checks in `postLedgerEntry` (`ledger.ts:176-177`).
- **ID uniqueness:** `CONSULT-<year>-<day>-<n>` plus invariant uniqueness check;
  notice id `NOTICE-CONSULT-<id>` unique per reply.
- **Phase/horizon:** tool phase `M/A/E`; Night finance composer resolves replies;
  dispatcher blocks Night mutations (`dispatcher.ts:1014-1035`); 365-day horizon
  cross-check via `addInfoDays` and the invariant day bounds.
- **Tick persistence:** fee posts synchronously in the handler, so the returned
  state already carries ledger + cash; `runTick` rechecks invariants after every
  system pass (`tick.ts:99-104`).
- **Rollback/failure:** all `requestConsultation` rejection branches return the
  incoming state before posting (`consultation.ts:190-226`); batch rollback uses
  session snapshots (per `lat.md/runner-internals.md`, committed-artifact).

## Gate summary (§3 seven gates)

| Stage | Exposed | Reachable | Executed | Effective | Observable+recoverable | Settled+durable | Repeatable+economical |
|---|---|---|---|---|---|---|---|
| 1 Identity/discovery | Partial (no letter tool; no metadata) | Yes | Yes | n/a | Partial (status omits bands) | Yes | n/a |
| 2 Does vs records | Yes | Yes | Yes | **No** | Partial (status only) | Fee only | No value path |
| 3 Best time | Yes | Yes | Yes | No consumer | Partial (arrivalDay post-commit) | Yes | No value path |
| 4 Worst time/lag | Yes | Yes | Yes | No consumer | Partial (no expiry) | Yes | No cancellation |
| 5 Booking/capacity | Partial (phantom path) | Partial (hidden letter chain) | Yes | Yes for record | Partial (`dispatched` misreport) | Yes | Double-bill risk |
| 6 Pricing/reputation | Yes | Yes | Yes | No outcome | Partial (no price disclosure) | Yes | Pure cost |
| 7 Service quality | Yes | Yes | Yes | **No** | Partial | Yes | Pure cost |
| 8 Cancellation/failures | Yes | Yes | Yes | Guards safe | Partial (no cancel; false dispatched) | No refund | Partial |
| 9 Interactions | Yes | Yes | Yes | Yes (only record+fee) | Yes | Yes | Yes |
| 10 Settlement/NAV | Yes | Yes | Yes | Yes (debit) | Partial (no reconcile tool) | Yes | Double-bill risk |
| 11 Standing | n/a | n/a | n/a | Standing-neutral (verified) | n/a | n/a | n/a |
| 12 Profit/repeat | Yes | Yes | Yes | No value path | Yes | Yes | Not verifiable |
| 13 Invariants/365d | Yes | Yes | Yes | Yes for invariants | Partial | Yes (source reason) | Not re-probed |

## Evidence classification of material claims

| Claim type | Class used |
|---|---|
| All source code facts, callers, guards, schemas, arithmetic | `source-verified` |
| Design-doc intent, published baseline/profitability figures, README/CHANGELOG statements | `committed-artifact` |
| Prior-audit IDs/probes (paid-consultation-farmer, postal-letter-triage-farmer) | `historical` |
| Dispatcher probe results / runtime success | **none** — no `runtime-probed` claims in this folder |

Source-derived arithmetic that is conclusive: arrival day = requested day + 1 with
correct year wrap; the fee is a balanced 5,000¢ debit/credit; every accepted
request posts exactly once; there is no labour consumer of the advice; and
`consult_union_rep` is absent from the registry. Source alone cannot prove that a
dispatcher call succeeds or that a fixed-seed season reaches a profitable
terminal state — those remain **not re-probed**.

## Scope guardrails honored

- No source, test, catalog, config or `lat.md/` file was modified.
- No sibling folder under `entity-readiness/contractors/` was written to.
- Deliverables were written only to
  `entity-readiness/contractors/union-representative/`.
- Other specialists, worker home lives and general farm operations were left
  out of scope except where the union-rep consultation directly depends on
  them (cash/ledger, the labour topic, and the letter dispatch).

## Deliverables produced

`README.md`, thirteen `stage-N-*.md` documents (one per §3 stage),
`findings-and-fixes.md`, and this `verification.md`.

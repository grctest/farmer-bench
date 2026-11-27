# Verification — `vet` specialist audit

## Method and authority

- Executed the single prompt `plan-prompt/contractors-10-veterinarian.md` under its §5 scope guardrails. Work stayed inside `/workspace/farmer-bench`; only `entity-readiness/contractors/veterinarian/` was written. No source, test, catalog, config or `lat.md/` file was modified.
- **Source-first:** all findings were formed from direct reads of current `src/` before consulting any prior audit. Prior folders were used only to preserve IDs/probes and are labeled **historical**.
- Design-doc contract: read all non-test `lat.md/*.md` (excluding `lat.md/tests/**` and `lat.md/.cache/**`) that exist, plus root `README.md` and `CHANGELOG.md`. The current implementation map used was `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`, `tool-catalog.md`, `tool-plumbing.md`, `tools.md`, `navigation.md`. `plans/` and `deferred/` were not used for status.
- Note: the prompt references design docs that do not exist in this checkout (`lat.md/consultation.md`, `lat.md/experts.md`, `lat.md/feed.md`, a `livestock-nutrition.ts` doc). Vet intent was instead grounded in `lat.md/information-programs.md`, `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/tool-*.md` and the current source. The prompt's `src/farmbench/engine/livestock/call-vet.ts` path is stale: the live owner is `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#callVetLivestock`.

## What was NOT done (per prompt)

- No `bun test`, no full check chain, no live model provider.
- No dispatcher probe of any kind; **runtime behavior is not re-probed**. No claim of runtime success is made anywhere in these documents.
- No use of `plans/` or `deferred/` to establish current status.

## Evidence labels

| Label | Use in this audit |
|---|---|
| **source-verified** | All stage traces, gate results and the eight findings — derived from current `src/` reads and the committed fallback-schema JSON |
| **committed-artifact** | `README.md` / `CHANGELOG.md` / `docs/reference/scripted-year-baseline.json` context (e.g. the ledger-cash fix note, reference profitability); dated evidence, not proof of today's behavior |
| **historical** | `agent-readiness-v6/routine-procedures-farmer/stage-5-vet-interplay.md` (RP-01/RP-03) — consulted after source findings were formed |
| **runtime-probed** | **None** |

## Persona frame used for analysis (source-only)

Seed 3, `standard` ruleset, declining-herd opening scenario, 365-day / 1,460-tick horizon. No profitability is inferred from seed 3 or from generic reference results; the economic verdict is **Not verifiable**.

## Trace inventory (required chain, all source-verified)

| Step | Symbol / location | Status |
|---|---|---|
| Registry assembly | `TOOL_REGISTRY` `tools/registry.ts:380-429`; `consultationToolEntries` spread at `:130` | one entry |
| Duplicate guard | `TOOL_BY_NAME` `tools/registry.ts:432-441` (throws on duplicate) | pass |
| Provider visibility | `providerVisibleTools` `tools/registry.ts:520-522`; `exportToolSchemas` `:586-645` | provider-visible |
| Schema parity | `tools/input-schema-fallbacks.json` `manage_consultation` keys = `action, specialistId, specialist_id, topic, subject, brief, question`; `fallbackArgKeysFor` `input-schema-fallbacks.ts:574-590` | all handler args/aliases admitted |
| State availability | `availableToolsForState` `tools/registry.ts:498-517`; `manage_consultation` has no gate; livestock tools gated by `LIVESTOCK_ONLY_TOOLS` `:485-495` | pass |
| Argument validation | `validateToolArgs` `runner/tool-validation.ts:39-71`; broad domain validation schema `tools/registry.ts:411` | pass |
| Normalization | `normalizeToolArgKeys` / `TOOL_ARG_ALIASES` `tools/registry-types.ts:206-290` (no vet-specific aliases; handler uses `stringArgAny` directly) | pass |
| Dispatch / idempotency | `invokeTool` `runner/dispatcher.ts:798-826`, `idempotencyKey` `:775`, bankruptcy gate `:1094` | pass |
| Handler | `tools/registry/consultation.ts:27-87`; `tools/livestock/registry-livestock-husbandry.ts:835-893, 1495-1516`; `tools/registry/animal-care.ts:950-1051` | pass |
| Engine mutation | `requestConsultation` / `advanceConsultationNight` `engine/consultation.ts:183-275, 282-345` | advice-only; no health change |
| Scheduler / Night | `createFinanceSystem` `engine/finance-system.ts:86-145`, consult pass at `:139`; `runTick` `engine/tick.ts:80` | pass |
| Observation | `consultationAlerts` `engine/consultation.ts:348-369`; `observe-views.ts:2147`; `buildObservation` `engine/observe.ts:1669-1758` | partial (`VET-02`) |
| Ledger / NAV | `postLedgerEntry` / `accountBalanceCents` `engine/ledger.ts:132-211`; `scoreFarmRun` `engine/scoring.ts:813` | pass |
| Invariants | `assertStateInvariants` `engine/state/invariants.ts:89`; `assertConsultationState` `invariants-extra.ts:1006-1044`; `assertLedgerBalanced` `ledger.ts:214` | pass |

## Cross-checks performed

- **Callers of every named helper:** `advanceConsultationNight` (one caller, `finance-system.ts:139`); `consultationAlerts` (one caller, `observe-views.ts:2147`); `COUNTERPARTY.vet` (no vet-loop caller — `VET-01`); `VET_SCRIPT_REQUIRED` (one raise site, `livestock-husbandry.ts:914`); `clearHerdDisease` (call_vet at `registry-livestock-husbandry.ts:871`).
- **Duplicate registrations:** none; `TOOL_BY_NAME` throws on duplicates and the vet consult appears once.
- **Schema parity:** full — generated closed schema plus broad validation schema cover every handler alias.
- **Caller-controlled economics:** none — fee, accuracy, bias, lag, caps and confidence are all catalog/engine-derived; no `costCents`/`confidence`/`suggestion`/`reputation` argument exists in the vet schema.
- **Units/integers:** `arrivalDay` bounded 1..365 (`invariants-extra.ts:1027-1030`); euthanasia `headCount` safe positive integer (`animal-care.ts:967-981`); brief length integer chars; fees integer cents.
- **ID uniqueness:** `CONSULT-${year}-${day}-${requests.length}` unique because records are never pruned (`consultation.ts:234`); enforced by `invariants-extra.ts:1012-1015`.
- **Phase/horizon:** consult tools M/A/E; Night-only reply; year-boundary arrival via `addInfoDays` `info-state.ts:196-205`.
- **Tick persistence:** consultation, herd, ledger and reputation all live in canonical `FarmState`; `assertStateInvariants` runs every tick and snapshot read.

## Verdicts recorded in README

- Overall: **Partially functional**
- Technical support: **Partially functional**
- Economic viability: **Not verifiable**
- Findings: **0 Critical / 1 High / 4 Medium / 3 Low**

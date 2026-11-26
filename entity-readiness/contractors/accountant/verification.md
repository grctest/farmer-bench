# Verification record — accountant contractor audit

## Verdict recorded

- **Overall: Partially functional.**
- **Technical support: Partially functional** — booking, fixed fee, 5-night resolution, ledger/cash settlement, observation and invariants are wired; advertised deliverables are not.
- **Economic viability: Not viable as modeled (source-verified structural conclusion); no runtime profitability measurement.**
- Findings: **Critical 1, High 3, Medium 2, Low 2** (8 total).

## What was done

1. Read the full audit prompt `plan-prompt/contractors-13-accountant.md`.
2. Read all non-test `lat.md/*.md` relevant to §1 (providers, finance, finance-night, information-programs, compliance-trade, scheduler, scoring, tool-catalog, tool-domains, tool-plumbing, tools, navigation) plus the current implementation map (`agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`) and root `README.md`, `CHANGELOG.md`. Excluded `lat.md/tests/**`, `lat.md/.cache/**`; did not use `plans/` or `deferred/` for status. No prior audit folder was read to establish status.
3. Re-derived behavior from current `src/` (source-first) along the full chain: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → handler → engine mutation → Night caller → observation → ledger/scoring → invariants.
4. Searched for callers of every named helper (`advanceConsultationNight`, `consultationAlerts`, `consultationsFor`, `requestConsultation`, `SPECIALISTS`, `suggestion`, `confidence`, `briefQuality`, `CONSULT_TOPICS`, caps).
5. Wrote deliverables only to `entity-readiness/contractors/accountant/`. No sibling folder, source file, test, catalog, config or `lat.md/` file was modified.

## What was NOT done (by contract)

- **No runtime probe.** Dispatcher probes are not authorized; no `bun test`, no full check chain, no live provider, no seed-1 season run. Every claim about behavior is source-verified (SV) or a source-derived arithmetic consequence (SV-arith), never runtime-probed (RP). No document claims runtime success.
- Design-intent statements are labelled committed-artifact (CA), not proof of current behavior. Historical audits (HIST) were not used as status evidence.
- Audit parameters: seed **not probed**; ruleset **standard** (README default, CA); opening scenario **default `createRun` opening state** (no custom scenario probed); horizon **365 days / 1460 ticks per year** (CA, `lat.md/agent-readiness.md:113`).

## `lat check`

Post-task `lat check` was invoked via the Lat tool and returned **"Check failed"** with no diagnostic detail; the `lat` CLI is not on the shell `PATH` in this environment, so no per-error detail could be captured. This is a baseline tool-environment result, not a change introduced by this audit: no `lat.md/` file was edited. The failure is recorded here rather than suppressed. Re-run `lat check` in an environment with Lat available and address any pre-existing errors separately.

## Evidence-class audit by claim type

| Claim type | Class used | Count / location |
|---|---|---|
| Registry entry, schema keys, handler routing, engine constants, ledger posting, Night caller, invariant checks, standing neutrality | SV | All 13 stage docs, evidence matrices |
| Derived timing/ID/cap/economic consequences from source code | SV-arith | stages 2, 3, 4, 5, 8, 12, 13 |
| Documented intent (what the accountant is *supposed* to produce) | CA | stage 1–13 "Design intent" rows |
| Prior audit status | HIST | **none used** |
| Runtime execution / dispatcher success | RP | **none claimed** |

## Key source anchors used (file:symbol)

- `src/farmbench/engine/consultation.ts#SPECIALISTS` (:16-65; accountant :41-48), `#requestConsultation` (:183-275), `#advanceConsultationNight` (:282-345), `#consultationAlerts` (:348-369), `#ConsultationRecord` (:121-136), `#SPECIALIST_TOPICS` (:99-108), `#CONSULT_SUGGESTIONS` (:111-119).
- `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` (:17-89).
- `src/farmbench/tools/registry.ts#TOOL_REGISTRY` (:380-429), `#availableToolsForState` (:498-517), `#providerVisibleTools` (:520-522), `#exportToolSchemas` (:586-645).
- `src/farmbench/tools/input-schema-fallbacks.json` key `manage_consultation`; `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (:574-590), `#toolArgSchema` (:904-920).
- `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys` (:276-317), `#TOOL_ARG_ALIASES` (:206-269), `#toolStatusForCode` (:334-352).
- `src/farmbench/runner/tool-validation.ts#validateToolArgs` (:39-71); `src/farmbench/runner/dispatcher.ts#invokeTool` (:798-820), `#idempotencyKey` (:774-793).
- `src/farmbench/engine/finance-system.ts#createFinanceSystem` (:86, night call :139); `src/farmbench/engine/systems.ts` (:206-215).
- `src/farmbench/engine/lender.ts#LENDER_PACKAGE_DOCUMENTS` (:42-49), `#lenderPackageStatus` (:86-94), `#lenderReviewWindowOpen` (:97-105), `#lenderFiledDocuments` (:386-393), `#lenderStandingBand` (:849-865).
- `src/farmbench/tools/registry/finance-credit.ts` file-package handler (:443-479); `src/farmbench/tools/registry/finance.ts` `project_cash_flow` (:717-760).
- `src/farmbench/engine/tax.ts#taxElectionState` (:104-129), `#section179DeductionCents`/`#bonusDepreciationPct` (:344-354), Night depreciation pass (:371-423).
- `src/farmbench/engine/ledger.ts#CHART_OF_ACCOUNTS` (:59, `professional_fees` :112), `#postLedgerEntry` (:132-190), `#accountBalanceCents` (:194-211).
- `src/farmbench/engine/scoring.ts#computeNav` (:635), NAV cash bucket (:508), `#scoreFarmRun` (:813).
- `src/farmbench/engine/observe-views.ts` consultation alert spread (:2147); `src/farmbench/engine/tick.ts#runTick` (:80-105); `src/farmbench/engine/state/invariants.ts` consultation check (:133), `#assertLedger` (:697-701); `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` (~:1010-1044).
- Sole live suggestion consumer: `src/farmbench/tools/registry/field-work-resistance.ts` (:127-153) — agronomist crop only.

## Reproducibility note

A reviewer can re-derive every SV claim by reading the anchors above in the current tree. The central finding (F-01) is an absence-of-caller proof: the `ConsultationRecord` has no artifact field and the only `suggestion` consumer filters for `agronomist`/`crop`, so no accountant reply can reach the lender package, tax election or NAV under the present source.

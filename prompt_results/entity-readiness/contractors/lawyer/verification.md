# Verification

Static re-verification on 2026-12-28 against the current `src/` and `lat.md/` tree for the `lawyer` provider. No runtime probe, `bun test`, full check chain or live model provider was run. No `src/`, test, catalog, config or `lat.md/` file was modified.

## Scenario recorded for a future probe (not executed)

| Field | Value |
|---|---|
| Seed | `contractors-lawyer-14` |
| Ruleset | `rulesetId: realism_v1` (default provenance) |
| Opening scenario | `farm-year-1y` (365-day catalogue baseline) |
| Horizon | 365 days / 1,460 ticks |
| Basis | lawyer contract consult on day 1 with a ≥80-character brief; consume the day-7 reply; attempt gated sales before and after a `blocked` draw and after the 90-day expiry |
| Execution status | **not run** (no operator authorization for a fixed-seed dispatcher probe) |

## Source anchors (all checked in the current tree)

| Anchor | File present | Symbol present | Exported | Occurrences in `src/` | Caller/consumer present |
|---|---|---|---|---|---|
| `src/farmbench/engine/consultation.ts#SPECIALISTS` | yes | yes | yes | 14 | `requestConsultation`, `advanceConsultationNight`, status readout |
| `src/farmbench/engine/consultation.ts#requestConsultation` | yes | yes | yes | 7 | `manage_consultation` request handler, `request_consultation` alias, `consult_union_rep` |
| `src/farmbench/engine/consultation.ts#advanceConsultationNight` | yes | yes | yes | 3 | `finance-system.ts:182` (Night) |
| `src/farmbench/tools/registry/consultation.ts#consultationToolEntries` | yes | yes | yes | 4 | `TOOL_REGISTRY` assembly (`registry.ts:150`) |
| `src/farmbench/tools/registry.ts#exportToolSchemas` | yes | yes | yes | 13 | dispatcher/provider schema export |
| `src/farmbench/engine/reputation.ts#COUNTERPARTY` | yes | yes | yes | 157 | reputation authority |
| `src/farmbench/engine/negotiation.ts#counterpartyKind` | yes | yes | yes | 47 | `community.ts:575`, `:899` only |
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes | yes | yes | 41 | sale/settlement guards |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 517 | all accounting |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | yes | 27 | season scoring |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | yes | 50 | observation builder |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | yes | 9 | simulation loop |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | yes | 32 | `runTick` (`tick.ts:122`) |
| `src/farmbench/engine/reputation.ts#REPUTATION_TRUSTED_MIN_SCORE` | yes | yes | yes | 2 | `reputationBand` |
| `src/farmbench/engine/consultation.ts#contractReviewBlock` | yes | yes | yes | 9 | `markets.ts:194`, `:1219`, `:1494`; `market-channels.ts:535`; `settlement-guard.ts:114` (unused `consent` branch) |
| `src/farmbench/engine/consultation.ts#contractReviewFor` | yes | yes | yes | 2 | `contractReviewBlock` |
| `src/farmbench/engine/consultation.ts#contractReviewVerdict` | yes | yes | yes | 3 | `advanceConsultationNight`, `contractReviewFor` |
| `src/farmbench/engine/consultation.ts#consultEnablingTool` | yes | yes | yes | 6 | status readout, `consultationAlerts` |
| `src/farmbench/engine/consultation.ts#consultationAlerts` | yes | yes | yes | 3 | `observe-views.ts:7624` |
| `src/farmbench/engine/consultation.ts#cancelConsultation` | yes | yes | yes | 3 | cancel handler |
| `src/farmbench/engine/consultation.ts#resolveSecondOpinion` | yes | yes | yes | 3 | resolve_second_opinion handler |
| `src/farmbench/engine/consultation.ts#consultationIsFresh` | yes | yes | yes | 10 | `contractReviewFor`, `consultationAdviceFresh`, `unionRepLabourAdvice` |
| `src/farmbench/engine/state/invariants-extra.ts#assertConsultationState` | yes | yes | yes | — | registered at `invariants.ts:203` |

All anchors resolve; no missing files, no unexported symbols, no zero-caller anchors except the intentionally unused `lotSettlementGuard` `consent` branch (reported as LAW-06).

## Source files cited

- `src/farmbench/engine/consultation.ts`
- `src/farmbench/engine/info-state.ts`
- `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/ledger.ts`
- `src/farmbench/engine/lender.ts`
- `src/farmbench/engine/negotiation.ts`
- `src/farmbench/engine/observe.ts`
- `src/farmbench/engine/observe-views.ts`
- `src/farmbench/engine/observe-alerts.ts`
- `src/farmbench/engine/reputation.ts`
- `src/farmbench/engine/scoring.ts`
- `src/farmbench/engine/tick.ts`
- `src/farmbench/engine/state/invariants.ts`
- `src/farmbench/engine/state/invariants-extra.ts`
- `src/farmbench/runner/dispatcher.ts`
- `src/farmbench/runner/tool-validation.ts`
- `src/farmbench/tools/registry.ts`
- `src/farmbench/tools/registry/consultation.ts`
- `src/farmbench/tools/registry/markets.ts`
- `src/farmbench/tools/registry/markets-tool-sell-spot.ts`
- `src/farmbench/tools/registry/market-channels.ts`
- `src/farmbench/tools/registry/community.ts`
- `src/farmbench/tools/registry/logistics.ts`
- `src/farmbench/tools/registry/markets-specialty.ts`
- `src/farmbench/tools/registry/advanced-systems.ts`
- `src/farmbench/tools/registry-types.ts`
- `src/farmbench/tools/settlement-guard.ts`
- `src/farmbench/tools/tool-codes.ts`
- `src/farmbench/engine/bees.ts`

## Design documentation read

- Root: `README.md`, `CHANGELOG.md`
- `lat.md/providers.md`, `lat.md/compliance-trade.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/information-programs.md`, `lat.md/season-workflows.md`, `lat.md/scheduler.md`, `lat.md/scoring.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, `lat.md/lat.md`

## Checks performed

- Exported-symbol, schema, phase, alias and availability registration for `manage_consultation` and `request_consultation`.
- End-to-end call chain: tool → `validateToolArgs`/`normalizeToolArgKeys` → handler → `requestConsultation`/`advanceConsultationNight` → `contractReviewBlock` → sale handlers; `finance-system` Night caller; tick invariant invocation.
- Ledger posting and NAV/scoring read (`postLedgerEntry` → `finance.cashCents` → `navCore` → `scoreFarmRun`).
- Search for every `contractReviewBlock` call site and for the ungated sale handlers.
- Search for a `lawyer` reputation key, dispute system and negotiation/consultation linkage.
- Static arithmetic for the 0.84 accuracy / 0.03 bias / 6-day lag fields and confidence ranges (no execution).

## Checks not performed (explicitly unverified)

- No fixed-seed 365-day run, no `bun test`, no full check chain, no live model provider, no `lat locate` semantic query (direct reads used).
- Runtime confirmation that a 365-day season reaches terminal state with the lawyer engaged; runtime money-minting or invariant behaviour was not observed, only read from source.
- No cache, prior-report or catalog mutation.

## Summary

- Anchors checked: 23; missing: 0; unexported: 0.
- lat.md documents read: 13 + README/CHANGELOG; unresolved references: 0.
- Findings: 0 Critical, 2 High (LAW-06 residual, LAW-08), 4 Medium (LAW-09…LAW-12), 4 Low (LAW-13…LAW-16).
- Overall verdict: **Partially functional**; economic verdict: **not viable**; runtime status: **not probed**.

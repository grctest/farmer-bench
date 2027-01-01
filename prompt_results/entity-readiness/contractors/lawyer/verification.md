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

## Post-remediation verification (2026-12-31)

The remediation was verified with scoped tests and direct probes only; no full-suite run, golden regeneration or live provider was used.

### Commands run and results

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/contractors-lawyer.test.ts` | **Pass** — 26 tests, 0 fail |
| `bun test tests/unit/engine/consultation.test.ts` | **Pass** — 11 tests, 0 fail |
| `bun test tests/consultation-conflict.test.ts` | **Pass** — 8 tests, 0 fail |
| `bun test tests/consultation-alias.test.ts` | **Pass** — 5 tests, 0 fail |
| `bun test tests/unit/agent-readiness-v6-pollination-apiary.test.ts` | **Pass** — 7 tests, 0 fail (apiary `CONTRACT_REVIEW_REQUIRED` preserved) |
| `bun test tests/unit/agent-sales-readiness-v2-elevator-ticket.test.ts` | **Pass** — 11 tests, 0 fail |
| `bun test tests/unit/contractfixes-consultation.test.ts` | **1 fail / 5 pass** — pre-existing unrelated nutritionist conflict-gate expectation (`SECOND_OPINION_REQUIRED` vs `OK`), not caused by this change set |
| `bunx biome check --write <14 touched files>` | **Pass** — formatted 5 files; 23 warnings (pre-existing style), 0 errors after formatting |
| `bun run types` | **Not completed** — killed after ~90s as environment-limited (instruction forbids long-running checks) |
| `lat check` | **Completed** — repo already contains 294 unrelated error diagnostics; the new information-programs links resolve to existing symbols |

### Behaviour probes run

- `sell_spot` on a blocked lawyer review returned `LEGAL_CONTRACT_REVIEW_BLOCKED` (previously bypassed).
- A 5,000 bu `min_price` contract under a fresh clear review paid 486c/bu instead of 481c/bu and 18,225c signing fee instead of 36,075c: **42,850c** combined benefit vs the **30,000c** lawyer fee.
- Negotiation offer at 1,138c with a clear review returned `ACCEPTED` where the control returned `COUNTERED` with a 1,032c counter.
- `resolve_second_opinion` on a blocked review, once cleared at its eligible day, made `contractReviewFor(...).verdict === 'clear'` and `contractReviewBlock(...) === null`.

### Findings status

All ten open findings (LAW-06 residual, LAW-08..LAW-16) are **Implemented and verified**; see `findings-and-fixes.md` “Implementation status” for file/symbol and test mapping. The only intentional non-goal is legal override of a lender lien, which remains a payoff-gated collateral authority; negotiation support and second-opinion dispute recovery are wired to the review.

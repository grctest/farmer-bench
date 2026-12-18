# Verification — ecosystem-credit stacking farmer

## Evidence discipline

- **source-verified** — every finding in this report was derived from current `src/farmbench` files and current `lat.md/` docs read in this session. Symbols were located with `grep`/direct reads; line numbers are current-source leads and are not treated as immutable.
- **committed-artifact** — `catalog/data/ecosystem-markets/programs.json` and `tools/input-schema-fallbacks.json` were read as dated committed data. They prove what is committed, not that today's runtime behaves identically.
- **runtime-probed** — **none.** No test command, check chain, CI gate, live model/provider call, or fixed-seed dispatcher probe was run. Per the operator constraint, the optional fixed-seed public-dispatcher probe was **skipped**; runtime behaviour was not re-probed. A source-derived impossibility or wiring gap can be proven statically, but no claim that a dispatcher path succeeds is made.
- **historical** — prior reports (`prompt_results/agent-readiness-v6/certified-organic-ecosystem-farmer`, `prompt_results/agent-environmental-readiness-v2/ecosystem-credit-integrity-farmer`) were consulted only after source findings were formed, and only to align finding IDs/labels. No prior report establishes current status.

Selected run context (recorded before evidence): seed **3**, standard/default ruleset, default opening (fields + machinery, no livestock/apiary, no ecosystem records), horizon **365 days / 4 phases / 1,460 ticks**. No profitability claim is made from these; source arithmetic prices credits but does not prove a profitable season.

## Gate verdicts by stage

| Stage | Exposed | Reachable | Executed | Effective | Observable/recoverable | Settled/durable | Repeatable/economical |
|---|---|---|---|---|---|---|---|
| 1 Practice mapping | pass | pass | pass | pass (latent EC-04) | partial (no mapping in observation) | pass | pass |
| 2 Evidence authority | pass | pass | pass | partial (EC-02) | partial (no evidence count) | pass | partial (year reuse possible) |
| 3 Single payment | pass | pass | pass | partial (EC-05) | pass | pass | pass |
| 4 Permanence & NAV | pass | pass | partial (voluntary only, EC-03) | partial (EC-03) | pass | pass | pass |
| 5 Reachability | pass | pass | pass | partial (EC-01) | partial (EC-06, EC-07) | pass | pass |

Technical support exists for every stage; the repeated-season path is year-keyed and does not carry payment forward. **Economic viability was not re-probed** and is not asserted.

## Symbol and caller coverage (source-verified)

| Named symbol from the prompt | Defined at | Live caller(s) found | Status |
|---|---|---|---|
| `ecosystemPracticeEligible` | `ecosystem-markets.ts:143` | `ecosystemEnrollmentRecord:191` | wired |
| `ecosystemEvidenceValid` | `ecosystem-markets.ts:237` | `verifyEcosystemCredits:488`, `verifyEcosystemCreditsForYear:558`, `verifyEcosystemCreditsFromState:657` | wired |
| `verifyEcosystemCreditsForYear` | `ecosystem-markets.ts:535` | `verifyEcosystemCreditsFromState:716` | wired |
| `verifyEcosystemCreditsFromState` | `ecosystem-markets.ts:633` | `verify_ecosystem_credits` (`advanced-systems.ts:2258`), scripted runner (historical lead, not re-verified) | wired |
| `ecosystemCreditPaymentCents` | `ecosystem-markets.ts:931` | `verifyEcosystemCredits:512`, `verifyEcosystemCreditsForYear:621`, `ecosystemSettlementCents:421`, `ecosystemNavCents:948`, `ecosystemPermanenceClawback:967,984` | wired |
| `ecosystemCreditsNavCents` | `ecosystem-markets.ts:747` | `scoring.ts:20,283` | wired |
| `programsToolEntries` | `tools/registry/programs.ts` | `enroll_ecosystem_market_season` (24.4), `cancel_ecosystem_enrollment` (24.5) | wired; verify lives in `advancedSystemsToolEntries` (124) |
| `ecosystemPermanenceClawback` | `ecosystem-markets.ts:954` | cancel handler + pending preview only; **no Night caller** | EC-03 |
| `expireEcosystemRecordsForState` | `ecosystem-markets.ts:834` | `compliance.ts:321` (Night) | wired |
| `advanceFinancialLifecycles` ecosystem block | `financial-lifecycle.ts:246-315` | `finance-system.ts:160` → `finance/lifecycle-night.ts:34` (Night) | EC-05 (second authority) |
| `ecosystemStackingConflict` / `ecosystemEnrollmentDuplicate` | `ecosystem-markets.ts:324 / 338` | `programs.ts:1606 / 1588`, `verifyEcosystemCreditsFromState:680`; **not** `advanced-systems.ts#enrollEcosystemTool` | EC-01 |
| `requiredActionsForPractice` | `ecosystem-markets.ts:266` | `ecosystemFieldPracticeEligible:303` | EC-04 (fail-open fallback) |
| `ECOSYSTEM_PRACTICE_REQUIRED_ACTIONS` | `catalog/ecosystem-markets.ts:20` | `requiredActionsForPractice:270` | wired (three distinct sets) |
| `ecosystemSettlementOnceKey` | `ecosystem-markets.ts:457` | explicit settle, both Night passes, `ecosystemCreditsNavCents` | wired |
| `assertEcosystemMarkets` | `state/invariants-advanced-systems.ts:1009` | called at `:319` | wired |

## Checks performed and results

1. **Registration uniqueness** — `grep` for each ecosystem tool name across `src/farmbench`; each appears in exactly one registry file. `TOOL_BY_NAME` throws on duplicates at construction (`tools/registry.ts`), so no shadow registration.
2. **Provider visibility / availability** — `providerVisibleTools()` (`tools/registry.ts:968`) filters only `placeholder`/`agentSafe`; none of the ecosystem tools set them. `availableToolsForState` (L1054) applies `prerequisite`/`available`/domain gates; none declared on these tools; `ecosystem_markets` is not in `activeDomains` (`active-domains.ts:11-35`). No hidden-state prerequisite found.
3. **Schema admittance** — `verify_ecosystem_credits` has a hand-written closed schema (`advanced-systems.ts:2204-2215`) that excludes `practiceVerified`; `recordId` is present in the committed arg-key table for settle/cancel (`tools/input-schema-fallbacks.json`) — older missing-`recordId` finding resolved.
4. **State-bound evidence** — confirmed `ecosystemEvidenceValid` with `state` matches against persisted `operationsLog` rows and field acreage (`ecosystem-markets.ts:250-262`); hand-built flags/actions are rejected. The year dimension is not checked (EC-02).
5. **Single settlement** — `postLedgerEntry` refuses a repeated once-key (`ledger.ts:169-174`); all three payment paths post under `ecosystemSettlementOnceKey`. NAV filters the same key (`ecosystem-markets.ts:751-757`). No money-mint path found in source.
6. **Year boundaries** — guards key on `startedYearIndex === clock.yearIndex` and settlement key includes the year, so a second season re-enrolls without carrying payment forward. The annual tool's catalog 3–5 year term places auto-settlement beyond a 365-day horizon; the short-term tool (1 year) and explicit settle are the in-season path.
7. **Guard paths fail safely** — every rejection returns the unchanged state (`state` not spread) with a specific code; no harness-crash path located in the audited helpers.

## Scope guardrails confirmation

- Farmer home life and post-death succession planning: not audited.
- Unrelated tech trees: not audited except where these credit tools directly depend on them (CRP/program conflict, operations log, scoring NAV).
- Hired labour/contractors: treated only as capacity inputs; no management-simulation audit.
- No source, test, catalog, config or `lat.md/` file was modified. Only files under `prompt_results/agent-readiness-v6/ecosystem-credit-stacking-farmer/` were written.

## What this verification cannot establish

- That a fixed-seed 365-day dispatcher run reaches terminal state: **not re-probed**.
- That the strategy is profitable on seed 3 (or any seed): no runtime/economic measurement.
- That committed reference artifacts reflect today's engine: they are dated evidence only; this audit did not run `reference:check` or regenerate artifacts.

## Reproducibility of this audit

All findings are reproducible by reading the exact symbols listed above in the current tree; each stage doc carries an evidence matrix with the public tool/schema, registration predicate, handler, mutation, Night caller, persisted state/invariant, observation, ledger/NAV and exact source symbol. Severity ranking, exact fixes and positive/negative regression scenarios are in `findings-and-fixes.md`.

# Verification method and evidence — `accountant`

## Task and scope

Audit the `accountant` paid specialist in FarmBench for agentic readiness, source-first, read-only. The full prompt is `prompts/plan-prompt/contractors-13-accountant.md`. Scope is the accountant and only the systems its engagement directly depends on (fee ledger, lender package document, tax election/filing, asset basis, consultation state and invariants).

## Fixed context

| Item | Value | Why |
|---|---|---|
| Seed | `contractors-accountant` | Fixed reasoning seed; the opening scenario itself uses `OPENING_SEED = 'farmbench'` for scenario draws (`scenario.ts` line 313) |
| Ruleset | `realism_v1` | The only `RulesetId` (`advanced-systems-state.ts`) |
| Opening scenario | Canonical `buildStartingState` default (`configId:'standard'`): 40 leased acres on F-001, cash 10,000,000¢, operating line 5,000,000¢, diesel + L-002/L-003/L-004 inventory, 60 layer hens, no owned land or warehouse receipts | `scenario.ts` (82–83, 190–237, 576–581, 767–816) |
| Horizon | 365 days, year 0, four phases/day, 1,460 ticks | `README.md`; `calendar.ts`; `SEASON_HORIZON_DAYS` |

No seed was executed. Draw-dependent statements are about the formula's range and the source arithmetic, not a realized roll.

## Evidence classes

- **source-verified** — read directly from the current source tree (the authority for every finding).
- **committed-artifact** — an existing test, doc or report in the repo. Not executed; it cannot establish current runtime status. Used only for cross-reference.
- **runtime-probed** — none. No dispatcher probe was authorized and nothing was executed against the engine.
- **historical** — older report claims. The previous report in this folder had two findings (ACC-A1 advice validation, ACC-A2 lag/deadline). ACC-A1 is superseded by the current `status` readout (accuracy/bias/conflict/topics) and the no-conflict accountant; ACC-A2 is carried forward in substance as ACC-M3 and expanded as ACC-H2.

## What was done

1. Read the prompt and the design docs (`lat.md/` non-test markdown, `README.md`, `CHANGELOG.md`), focusing on `information-programs.md`, `finance.md`, `finance-night.md`, `scheduler.md`, `scoring.md`, `compliance-trade.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`, `providers.md` and the `lat.md` index.
2. Traced the accountant from `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `validateToolArgs`/`normalizeToolArgKeys` → `invokeTool` → `registry/consultation.ts` → `consultation.ts` → `finance-system.ts` Night → observation → ledger/NAV → invariants.
3. Followed every accountant artifact consumer: `resolveProjectionArtifact`/`verifiedProjectionDocumentKeys` → `file_lender_package`; `TAX_ELECTION_PREFIX` → `recordedTaxElectionAssetClass`/`applyTaxElection`; `TAX_FILED_PREFIX` → `file_tax_return`/`postUnderpaymentPenalty`/`postYearEndTaxExtension`/`taxAuditNight`.
4. Checked the return codes of every accountant-adjacent handler against `tool-codes.ts`.
5. Read the existing entity tests as committed artifacts (`tests/unit/entity-readiness/contractors-accountant.test.ts`, `tests/unit/contractfixes-consultation.test.ts`, `tests/consultation-alias.test.ts`) without running them.

Only read-only shell commands were used (`ls`, `find`, `grep`, `git log -S`). No file outside `prompt_results/entity-readiness/contractors/accountant/` was modified. No `bun test`, no check chain and no live model provider was invoked.

## Why no runtime probe

The prompt allows a minimal fixed-seed public-dispatcher probe only with explicit operator authorization. None was given, so every runtime claim is marked "not re-probed". Source-derived arithmetic can prove an impossibility (for example the same-Night duplicate marker set) but cannot prove a dispatcher path succeeds.

## Limitations

- The RNG stream was not sampled, so the exact accountant confidence for the fixed seed is unknown; the report reasons about the full range [0.76, 0.96] for a full brief.
- The opening borrowing base was derived statically from the opening literals (tagless herd, receiptless lots, leased parcel, no prepaid inputs) rather than read from a run.
- The economic verdict is conditional arithmetic, not a measured season result.
- Existing tests were read but not executed; they are committed artifacts only.

## Verdict rationale

- **Overall: Partially functional.** The single-engagement loop (request → 20,000¢ fee → 5-day Night reply → projection artifact → lender gate) is present and connected in source. The accountant's broader advertised service (tax filing and election) writes authoritative tax markers with broken settlement semantics, the projection freshness gate is missing, and a realistic two-request night violates a state invariant. Repeatability and economics were not runtime-verified.
- **Technical support: Partially functional.**
- **Economic: not established; conditional.** The fee is a real 20,000¢ NAV cost. It is worth paying only when the projection completes an in-window lender package and the borrowing base is material (0.2 × min(5,000,000, base) of capacity plus 1 pt of spread). At the opening state the base is 0, so the fee is a loss; the tax-marker side effects can add a penalty and block the real return. No seed establishes profitability.

## Finding summary

| Severity | Ids |
|---|---|
| Critical | ACC-C1 |
| High | ACC-H1, ACC-H2, ACC-H3, ACC-H4 |
| Medium | ACC-M1 … ACC-M7 |
| Low | ACC-L1 … ACC-L8 |

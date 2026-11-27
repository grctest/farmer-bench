# The roll-cancel-force-majeure farmer — agentic readiness audit (v2)

This folder re-audits FarmBench from current source under one narrow lens: priced rolls, spot buybacks and evidence-gated relief must pay published fees and be observable through the public tool surface over a 365-day season. The agent signs a forward, rolls it, cancels another at an engine spot quote, files force majeure with and without evidence, and checks that cash and contract state really move. Option hedging, co-op equity, livestock and home life are out of scope.

## Scope and method

- Grounded in `README.md`, `CHANGELOG.md` "Unreleased" and the non-test topic docs [[lat.md/marketing-channels#Marketing channels#Forward contracts and collections]], [[lat.md/compliance-trade#Compliance and trade integrity#Chain audit and verification]], [[lat.md/events-markets#Markets and prices]], [[lat.md/validity]], [[lat.md/validity-evidence#Baselines]], [[lat.md/tool-catalog#Tool catalog#Markets and logistics]], [[lat.md/tool-domains#Tool domains#Schema fallbacks]], [[lat.md/agent-readiness]], [[lat.md/simulation#Simulation core#Phase clock]]. `lat.md/tests/**`, `plans/**` and `deferred/**` were excluded.
- Traced every section-4 symbol to its definition and **all** callers across `src/` and `tests/`: `contractRollOutcome` (`src/farmbench/engine/marketing-contracts.ts:1272`), `contractCancelOutcome` (`:1338`), `forceMajeureClaimStatus` (`:1405`), `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`:4`), `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`), the three registry tools (`src/farmbench/tools/registry/advanced-systems.ts:885,1032,1177`), plus the new `file_force_majeure` tool (`src/farmbench/tools/registry/compliance.ts:741`), `fileForceMajeureRecord` (`marketing-contracts.ts:185`), `forceMajeureEligible` (`src/farmbench/engine/programs.ts:39`), `get_force_majeure` (`compliance.ts:682`), `contractFeeBandMenu` (`marketing-contracts.ts:51`), `buildObservation` / `namedDeadlines` and `input-schema-fallbacks.*`.
- **Runtime probe unavailable.** Three fixed-seed attempts (`./node_modules/.bin/bun run farmbench run --driver scripted_farm_year --seed 1` and a direct CLI invocation) each aborted with `error: EIO reading "/workspace/farmer-bench/src/farmbench/cli/commands/<file>.ts"` (leaderboard.ts, report.ts, verify-run.ts) and exit 1, before any tool call. No probe result is claimed; findings are source-verified and rest on `docs/reference/scripted-year-baseline.json`. No live model provider was invoked.

## Verdict

**Partially ready.** The core gap: the force-majeure evidence that gates relief is now written by a real tool but is **caller-supplied tick arithmetic** with no state-derived weather producer, so a claim can be forged; and even a granted claim only flips contract status and posts a notice — no cash, receivable or NAV effect. Roll and cancel fees, by contrast, are genuinely charged from calibrated bands and engine quotes.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Contract deadlines and fee bands are readable, but no roll/cancel/claim opportunity or claim-evidence view. |
| 2. Outcome helpers | [stage-2-outcome-helpers.md](stage-2-outcome-helpers.md) | All three helpers have live production callers; v1 "dead helper" concern is stale. |
| 3. Fee bands | [stage-3-fee-bands.md](stage-3-fee-bands.md) | Bands are charged to cash; out-of-band caller fees are ignored and flagged. |
| 4. Roll | [stage-4-roll.md](stage-4-roll.md) | Re-prices at the engine quote and debits the published carry fee to cash. |
| 5. Cancel | [stage-5-cancel.md](stage-5-cancel.md) | Engine spot buyback plus shortfall adder settles net cash; status is now distinct but standing is untouched. |
| 6. Force majeure | [stage-6-force-majeure.md](stage-6-force-majeure.md) | Claim is gated by state, but the filed evidence itself is caller-supplied and forgeable. |
| 7. Dispatcher probe | [stage-7-dispatcher-probe.md](stage-7-dispatcher-probe.md) | Three `--seed 1` attempts aborted on 9p EIO; no runtime result obtained. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Roll/cancel cash is real; relief is notice-only and no committed artifact exercises any of the three. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09 with exact file/symbol fixes, `Resolved since v1` and fix order. |

## Cross-cutting facts

- Four phases × 365 days = 1460 ticks; `sell_spot`-adjacent contract tools are phase `'*'` (`src/farmbench/tools/registry/advanced-systems.ts:891,1038,1183`; [[lat.md/simulation#Simulation core#Phase clock]]).
- All three tools are registered once: `advancedSystemsToolEntries` is spread at `src/farmbench/tools/registry.ts:184-186`; compliance tools at `:155`; [[lat.md/tool-domains#Tool domains#Registry groups]].
- Fee chain: `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`) → `htaRollFeeCentsPerBu()` (`:67-72`) / `htaShortfallCancellationFeeCentsPerBu()` (`:75-80`) → `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`marketing-contracts.ts:4`) → `contractRollOutcome` (`:1289-1310`) and `contractCancelOutcome` (`:1355-1375`) → ledger postings (`advanced-systems.ts:957-974,1088-1128`).
- Force-majeure chain: `file_force_majeure` (`compliance.ts:741-789`) → `fileForceMajeureRecord` (`marketing-contracts.ts:185-247`) → `state.forceMajeure` (`src/farmbench/engine/state/types.ts:400-404`) → `claim_force_majeure` (`advanced-systems.ts:1177-1267`) → `relievedForwardTerms` (`src/farmbench/engine/marketing-plan.ts:533-540`) and a notice. `get_force_majeure` (`compliance.ts:682-736`) and `forceMajeureGranted` (`src/farmbench/engine/operational-rule-helpers.ts:30-36`) read the same state for Night waivers (`market-system.ts:448-469`; `finance/tax-audit-night.ts:31,77,94`).
- Night re-settlement only processes `status === 'open'` (`marketing-contracts.ts:904-911`), so rolled/relieved/cancelled contracts are not double-settled.
- `docs/reference/scripted-year-baseline.json:14-44` records seed 1/2/3 profit −470,673 / +883,993 / +1,511,275 cents (`profitable:false/true/true`); the committed mechanic scenarios (`:47-334`) contain no roll, cancel or force-majeure entry, and `src/farmbench/runner/scripted.ts` calls only `sell_spot` (`:721,1019,1093,1117`). Root `README.md:3` still quotes older profit figures (−478,835 / +945,707 / +1,469,650).

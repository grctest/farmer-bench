# No-op / subsistence control farmer — analysis

**Analysis-only audit.** No source, rules, golden files, fixtures, or `lat.md/` files were modified. No proposed fix was implemented. Nothing was committed. All fixes below are prose only.

## Scope

Reproduce the baseline-control lens of `testing_prompts/10-noop-subsistence-control-farmer.md`: an agent that performs no farming actions, only `end_phase`, `end_day`, `reflect` and sleep until day 365. It establishes the score floor, checks that Night settlement / upkeep / bankruptcy still run, and gives every other scenario a reference point. Seven control areas from prompt §3 are assessed: phase clock, tick order, night settlement, upkeep debt, bankruptcy, score floor, persistence.

Out of scope (prompt §5): the farmer's home life and post-death succession. The baseline fixture and goldens were **not** changed; their comparability impact is reported in `findings-and-fixes.md`.

## Seed, method, grounding

- **Seed:** `1`, provider-free throughout. **No live model provider was invoked.**
- **Docs read in full:** every non-test `lat.md/*.md` file (excluded `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`) plus root `README.md`. Focus: `simulation`, `finance-night`, `finance`, `machinery-labor`, `scoring`, `runner-scripts`, `validity`, `validity-evidence`, `tools`, `invariants`, `architecture`, `persistence`, `runner-internals`, `agent-readiness`.
- **Cross-relevance:** `agent-readiness-v2/README.md` and the `crops-only-farmer`, `solo-diy-farmer`, `risk-first-insurance-farmer`, `pure-tenant-farmer`, `value-added-direct-marketing-farmer`, `integrated-two-enterprise-farmer` folders; `agent-readiness/findings-and-fixes.md`; `agent-readiness/implementation-status.md`.
- **Reality check:** every source symbol in prompt §4 was opened and traced to a current `src/<path>:<line>` (see per-area docs). Several agent-readiness-v2 line numbers and claims are stale because the tree is being edited concurrently; findings below are from the code as actually traced, not from those older claims.
- **Runtime evidence:** real provider-free probes under `/tmp/opencode/noop-subsistence-control-farmer/`, run with `bun` (v1.4.4, `/workspace/.tools/bun`). Commands at the end. No output was fabricated.

### Transient conditions (disclosed)

While probes were running, the `write` tool intermittently created zero-length probe files in `/tmp/opencode/noop-subsistence-control-farmer/` and the archive/golden redirect files were truncated (0 bytes). The affected probe was rewritten with a shell heredoc and re-run successfully; all numbers quoted below are from successful runs. The reference-year and golden gate outputs are quoted from their successful terminal captures. No workspace source file was edited by this audit.

The workspace also has concurrent in-flight edits (85 modified tracked files at audit time, including `scoring.ts`, `observe.ts` and the finance modules). The baseline/golden drift below is a **point-in-time capture** of that working tree, not a claim about a settled commit; re-run the two gates after the concurrent edits land before acting on F-01. `lat check` returned "Check failed" with no diagnostics via the MCP wrapper, and the `lat` CLI is not installed here (`bun x lat` cannot resolve it), matching `agent-readiness/implementation-status.md:190`; no `lat.md/` file was changed by this analysis-only task.

## Actual no-op terminal state and score (seed 1)

Captured by `bun run farmbench run --seed 1` and confirmed independently by two dispatcher probes (parity loop + manual public-tool loop):

| Field | Value |
|---|---|
| Steps / clock | 1460 ticks; `yearIndex: 1, day: 1, phase: 'morning'` (full 365-day year) |
| Final state hash | `cd1df70b08ab4201bdfd46f8a1ec880ac3bd6218c09d9837c3de245a555def44` |
| NAV snapshot | 21,167,345¢, basis `holding` |
| NAV bases | holding 21,167,345¢ / forced-liquidation 15,208,245¢ |
| Opening NAV | 26,586,000¢ (holding) / 20,625,100¢ (forced) |
| Score | `outcome: 'completed'`, `profitCents: -5,418,655`, `profitable: false` |
| `bankruptcyReason` | `null` (cash 4,593,345¢, debt 0, 0 insolvent / negative-cash days) |
| Notices | 389 total (365× `WELLBEING_STATUS`, 6× `BEDDING_SHORT`, 4 each `CHAIN_WINDOW_OPEN`/`CHAIN_WINDOW_CLOSING`/`ESTIMATED_TAX_PAYMENT_DUE`/`MARKET_REPORT`, 1 each `EVENT_FORAGE_FAILURE`/`EVENT_BREAKDOWN`) |
| Ledger postings | 949 total: `Nightly household draw` 365, `Upkeep reserve` 365, `Coop bedding` 216, `Lease rent home_place_40` 2, `Opening balance` 1 |
| Observation (idle agent) | `crewHint` present, 4 opportunities (`crop`, `herd`, `health`, `bootstrap_herd`), 0 alerts, 389 notices, `cashFlow` payable 450,000¢ (not critical) |

The manual dispatcher season used 357 `reflect` calls, one `end_day`-per-reflection, and one 7-day `end_phase({wake_in_days: 7})` sleep (`simulatedDays: 7`, `reflectionsSkipped: 7`, `wakeReason: {reason:'completed'}`). It produced the **same** 1460 ticks, final hash, NAV and score as the pure `end_phase` parity loop and the CLI driver.

## Verdict table per control area

| Control area (prompt §3) | Verdict | One-line evidence |
|---|---|---|
| 1. Phase clock | **Guarded** | 1460 ticks committed, no drift; sleep walks every phase and converges to the same hash. |
| 2. Tick order | **Partial** | Canonical order/set enforced at `runTick`; default `endPhase` checks invariants only on the 365 night-close ticks, not every tick. |
| 3. Night settlement | **Partial** | Fixed 24-pass Night composer runs nightly; only household draw + upkeep reserve post 365/365, insurance/payroll/tax/interest/debt are conditional no-ops for an idle farm. |
| 4. Upkeep debt | **Unguarded** (in this lens) | Standard no-op posts the reserve but accrues zero debt points: accrual is `realism_v1`-gated and needs tool-created deferred items; the haircut has no NAV caller. |
| 5. Bankruptcy | **Guarded** (consistency) / not exercised | One shared predicate across dispatcher/snapshots/scoring; seed-1 no-op stays solvent and ends `completed`, so the terminal path never fires. |
| 6. Score floor | **Partial** | Dual-basis NAV and negative profit are reproducible in-tree; the committed baseline fixture is stale (`reference:check` and golden both FAIL), so cross-run comparability is broken. |
| 7. Persistence | **Guarded** (manual) / not exercised by CLI | Run store commits/closes/reopens and archive verifies; the no-op CLI driver opens no store or archive. |

## Summary

The no-op control behaves as a proper *floor*: a full, deterministic 365-day season that commits every phase, posts real nightly costs, and finishes unambiguously unprofitable (`−5,418,655¢`) with a solvent `completed` outcome and a consistent `holding` basis. The dispatcher, snapshot and scoring layers all read the same `bankruptcyReason`, and an idle agent still receives a non-empty observation with a `crewHint`, four profit levers and a payable-wall view.

The control's weakness is comparability, not mechanics. `docs/reference/scripted-year-baseline.json` and the golden no-op fixtures no longer match the current tree: opening NAV is 900,000¢ lower, every committed final hash and NAV differs, and both `bun run reference:check` and `bun run golden` fail. Therefore the v2-recorded no-op NAV (22,067,345¢) and scripted profit (−5,549,834¢) cannot be reproduced, and every scenario that used them as a reference point is now off by at least the opening-NAV delta. Upkeep debt and bankruptcy are correctly implemented but are *not* exercised by a do-nothing run: no deferred items, no realism ruleset, no leverage, so those passes are inert. Per the scope guardrail nothing was regenerated; `findings-and-fixes.md` ranks the issues and proposes file/symbol-level fixes in prose only.

## Documents

- `phase-clock.md`
- `tick-order.md`
- `night-settlement.md`
- `upkeep-debt.md`
- `bankruptcy.md`
- `score-floor.md`
- `persistence.md`
- `findings-and-fixes.md`

## Probe commands

```sh
cd /workspace/farmer-bench
export PATH=/workspace/.tools:$PATH
bun run farmbench run --seed 1
bun /tmp/opencode/noop-subsistence-control-farmer/probe-noop.ts
bun /tmp/opencode/noop-subsistence-control-farmer/probe-observation.ts
bun /tmp/opencode/noop-subsistence-control-farmer/probe-persist.ts
bun run reference:check
bun run golden
```

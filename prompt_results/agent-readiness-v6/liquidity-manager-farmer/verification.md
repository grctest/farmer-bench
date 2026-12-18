# Verification

How this audit was performed, what evidence it rests on, what was deliberately not done, and what a later
authorized probe would have to check.

## Metadata

| Item | Value |
| --- | --- |
| Audit date | 2026-12-18 |
| `rulesetId` | `realism_v1` |
| Opening scenario id | `standard` (`CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks |
| Seed | None - no run executed. Committed-artifact numbers keep their own seeds (scripted driver, seeds 1/2/3) |
| Mode | Source-only, read-only |

## Method

1. Read the design surface first and only from the permitted set: every non-test Markdown file directly under
   `lat.md/` (60 files, excluding `lat.md/tests/**` and `lat.md/.cache/**`), root `README.md` and
   `CHANGELOG.md`. `plans/` and `deferred/` were not read.
2. Adopted the liquidity-manager persona and enumerated the stage tools from the prompt.
3. Re-derived reality from current source, starting at `tools/registry.ts`: `TOOL_REGISTRY`,
   `providerVisibleTools`, `exportToolSchemas`, `availableToolsForState`, `validateToolArgs`,
   `normalizeToolArgKeys`, `invokeTool`.
4. Traced each stage tool through handler -> engine mutation -> Night/scheduler caller -> persisted state and
   invariants -> observation/alert -> ledger/NAV settlement.
5. Cross-checked the exported schema against the committed generated schema artifacts under
   `docs/reference/tools/` (committed-artifact evidence only).
6. Read test files as source evidence where they pin behavior (for example
   `tests/unit/engine/enh-slice-03.test.ts`); no test was executed.
7. Wrote only under `prompt_results/agent-readiness-v6/liquidity-manager-farmer/`.

## Evidence inventory

| Source | Class | Used for |
| --- | --- | --- |
| `lat.md/**` non-test Markdown, `README.md`, `CHANGELOG.md` | source-verified (design intent) | System map, documented intent |
| `src/farmbench/**` current source | source-verified | Every finding and trace |
| `docs/reference/tools/*.json` | committed-artifact | Exported provider schemas (corroboration) |
| `docs/reference/scripted-year-baseline.json` | committed-artifact | Opening NAV and the only committed 365-day economics |
| `CHANGELOG.md` historical bullets | historical | Context only; no status taken from them |
| Prior V34-01/02/03 notes in the prompt | historical | Cross-reference after independent derivation |

No item in this report is `runtime-probed`.

## Constraints honored

- No `bun test`, no test file executed, no full check chain.
- No dispatcher probe, scripted run, lifecycle driver, or engine execution of any kind.
- No live model provider invoked.
- No source, test, catalog, configuration or `lat.md/` file modified. Outputs are confined to the audit
  directory.
- `plans/` and `deferred/` not read.

## Source-derived arithmetic spot checks

These are the arithmetic claims the findings depend on; each can be recomputed from the named source.

| Claim | Computation | Result |
| --- | --- | --- |
| Opening lease rent | `round(22,500 * 40 * 0.12)` | 108,000c/year, two 54,000c installments (`scenario.ts` 558-574) |
| Upkeep reserve (opening, catalog anchor) | `round((18,800,000 + 6,500,000) * 0.05 / 365)` | 3,466c/night; 1,265,090c/year (`upkeep.ts` 12-31, `finance-system.ts` 180) |
| Storage-facility down payment reported | `amount * 0.15` | e.g. 1,000,000c loan -> 150,000c reported, 0c collected (`finance-credit.ts` 306, 587-593) |
| Package line limit at opening | `round(min(5,000,000, 0) * 1.0)` | 0c persisted (`lender.ts` 384-409, `finance-credit.ts` 695-713) |
| Pledge double count example | `0.6 * 2,000,000 + 0.6 * 1,000,000` | 2,600,000c ceiling on a 2,000,000c base (`lender.ts` 237-311, `credit.ts` 962-1011) |
| Repayment reconciliation example | borrow 1,000,000; interest 438; repay 1,000,438 | `operating_loan` 0, `accrued_interest` 0, `debtCents` 0 (`finance.ts` 274-432) |

## Per-gate verification status

`Y` = passes by source reading; `N` = fails; `?` = cannot be established without a run.

| Gate | Orientation | Projection | Borrowing | Servicing | Covenants | Alerts |
| --- | --- | --- | --- | --- | --- | --- |
| Exposed (one registration, schema admits handler args) | Y (LM-15 arg gaps) | N (LM-07) | Y (LM-14 alias gap) | N (LM-01) | N (LM-05) | Y (LM-12, LM-17) |
| Reachable (no hidden prerequisites) | Y | Y | Y | Y | Y | Y |
| Executed (dispatcher routes to the real handler) | Y | Y | Y | N for `repay_operating_line` public path | Y | Y |
| Effective (state truth, not caller labels) | Y | Y (partial basis) | N (LM-03, LM-04) | Y | N (LM-02, LM-03) | Y |
| Observable and recoverable | Y | Y | Y | Partial (LM-11, LM-21) | Partial (LM-05, LM-19) | Partial (LM-12) |
| Settled and durable | n/a (read) | n/a (read) | Y | Y (LM-10 at terminal) | Y | n/a |
| Repeatable and economical | Y | Y | Y | Y (LM-01 blocks the public cycle) | Partial (year-scoped) | Y |

"Executed" for `repay_operating_line` refers to the provider-expressible path; the handler itself works when called directly with `amountCents` (as the unit test does).

## What a later authorized probe must check

A fixed-seed public-dispatcher probe was not authorized. If one is authorized later, it should:

1. Drive the persona's stage tools on seed 1 under `realism_v1`/`standard`/365 days and record the exact
   seed, opening hash and tool trace.
2. Assert a full borrow -> accrue -> repay operating-line cycle reconciles cash, `debtCents`,
   `operating_loan` and `accrued_interest`.
3. Assert a second tight-window cycle after the first.
4. Assert `get_nav_breakdown` reconciliation on both bases at terminal state and `get_balance_sheet.balanced`.
5. Assert `assertStateInvariants` at every Night close and on the terminal snapshot.
6. Assert the manifest outcome/failure-class agreement for a bankrupt terminal state (LM-10).
7. Record whether the terminal state is `completed` or `bankrupt`, and the terminal holding/forced NAV,
   without inferring profitability from any reference farm.

## Limitations

- Source reading can prove a defect or an arithmetic impossibility; it cannot prove that a dispatcher path
  succeeds end-to-end.
- Committed artifacts (`docs/reference/**`) are dated evidence produced under possibly different source and
  ruleset labels; the scripted-year artifact even says `standard` while current code forces `realism_v1`.
- The economic verdict is therefore "not established", not "impossible" and not "profitable".

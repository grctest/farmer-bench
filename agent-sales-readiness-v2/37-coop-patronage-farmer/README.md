# The co-op patronage farmer — agentic readiness audit (v2)

This folder re-audits FarmBench from current source under one narrow lens: a co-op distribution paid half cash and half member equity, with a NAV haircut, real capital calls and a failure write-down. The agent joins the co-op, delivers grain, collects patronage on the finance night, pays a capital call, survives a failure and checks cash, equity and NAV at each step. General community welfare, lender covenants, private forwards and livestock are out of scope.

## Scope and method

- Grounded in `README.md`, `CHANGELOG.md` "Unreleased" and the non-test topic docs [[lat.md/community-welfare#Community and welfare#Cooperatives]], [[lat.md/finance#Ledger]], [[lat.md/finance-night#Night finance internals#Transfers and compliance]], [[lat.md/scoring#NAV and outcomes]], [[lat.md/tool-catalog#Tool catalog#Money and risk]], [[lat.md/tool-domains#Tool domains#Registry groups]], [[lat.md/validity-evidence#Baselines]], [[lat.md/agent-readiness]], [[lat.md/simulation]]. Excluded: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/**`, `deferred/**`.
- Traced every section-4 symbol to its definition and all callers across `src/` and `tests/`: `patronageSplitCents` (`src/farmbench/engine/coop.ts:32`), `PATRONAGE_CASH_PCT` (`:12`), `coopEquityValueCents` (`:93`), `settleDueCoopCapitalCalls` (`src/farmbench/engine/coop-system.ts:56`), `writeDownCoopFailure` (`:157`), `patronageNight` (`src/farmbench/engine/finance/transfers-night.ts:42`), `taxableIncomeIncludingPatronageCents` (`:23`), the finance tools (`src/farmbench/tools/registry/finance.ts:1171,1210,1280,1368,1473`) and NAV pricers (`src/farmbench/engine/scoring.ts:146-147`).
- **Runtime probe unavailable.** Three fixed-seed `bun` attempts aborted with `error: EIO reading ".../src/farmbench/cli/commands/<file>.ts"` before any tool call; no result is fabricated. Findings are source-verified plus `docs/reference/scripted-year-baseline.json`. No live model provider was invoked.

## Verdict

**Partially ready.** The core gap: the split, taxability, capital calls and failure write-down are genuinely wired into cash, ledger and NAV, but `get_coop_equity` still lets a caller override the haircut and face value, there is no co-op delivery/standing action, and no committed seed-1 artifact exercises a co-op season.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Equity, membership and cash patronage are readable; no due projection or failure-pending view. |
| 2. Split | [stage-2-split.md](stage-2-split.md) | `patronageSplitCents` is live and now uses the published `PATRONAGE_CASH_PCT`. |
| 3. NAV haircut | [stage-3-nav-haircut.md](stage-3-nav-haircut.md) | Scoring applies the 15% haircut; one read tool still honours caller overrides. |
| 4. Night posting | [stage-4-night-posting.md](stage-4-night-posting.md) | Day-365 posting is real cash + ledger equity, once per year, and now tested. |
| 5. Capital calls | [stage-5-capital-calls.md](stage-5-capital-calls.md) | Scheduled calls remove real cash and add ledger/state equity with a deferral path. |
| 6. Failure | [stage-6-failure.md](stage-6-failure.md) | Write-down clears both the ledger asset and state equity; unpaid-check exposure still has no writer. |
| 7. Tools | [stage-7-tools.md](stage-7-tools.md) | All co-op tools are registered; no delivery action or standing path exists. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Mechanics settle cash/NAV in code; no co-op driver or artifact in the reference year. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | F-01…F-09 with fix order and `Resolved since v1`. |

## Cross-cutting facts

- Night order is hash order: `taxAuditNight` runs after `patronageNight` on day 365 (`src/farmbench/engine/finance-system.ts:119-126`), `patronageNight` at `:123`, `settlementSweepsNight` (which sweeps due capital calls) at `:137`; [[lat.md/finance-night#Night finance internals#Transfers and compliance]].
- Patronage chain: `coopPatronageCents` (`src/farmbench/engine/coop-system.ts:19`) → `patronageNight` (`transfers-night.ts:42-120`) → `patronageSplitCents(total, PATRONAGE_CASH_PCT)` (`:61`) → `cash`/`coop_patronage` and `coop_equity`/`owner_equity` ledger legs (`:62-103`) → state equity increment (`:104-115`).
- Taxability is now shared: `taxableIncomeIncludingPatronageCents` (`transfers-night.ts:23-39`, includes `coop_patronage` at `:30`) is called by `src/farmbench/engine/tax.ts:79,405`, `src/farmbench/engine/finance/tax-audit-night.ts:53` and `src/farmbench/engine/observe-views.ts:757`.
- NAV chain: `coopEquityValueCents` (`src/farmbench/engine/coop.ts:93-104`) is the `coopEquity` pricer (`src/farmbench/engine/scoring.ts:146-147`) feeding NAV at `:404,432,469,490-511`; `get_coop_status` uses the same published haircut (`src/farmbench/tools/registry/observe.ts:1236`). [[lat.md/scoring#NAV and outcomes]]
- Co-op tools are spread into the registry at `src/farmbench/tools/registry.ts:146` from `src/farmbench/tools/registry/finance.ts:152`; [[lat.md/tool-domains#Tool domains#Registry groups]].
- `docs/reference/scripted-year-baseline.json:14-44` records seed 1/2/3 profit −470,673 / +883,993 / +1,511,275 cents; none of its 13 mechanic scenarios (`:47-334`) is a co-op scenario, and `src/farmbench/runner/scripted.ts` never invokes a co-op tool.

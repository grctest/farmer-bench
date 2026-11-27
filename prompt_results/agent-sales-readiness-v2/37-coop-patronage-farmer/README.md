# The co-op patronage farmer — agentic readiness audit (v2)

Re-audit of FarmBench under one narrow lens: half cash / half equity patronage with a NAV haircut, capital calls and a failure write-down. The agent joins, delivers, collects patronage, pays a call and survives a failure, checking cash, equity and NAV. Home life, succession, lender covenants, private forwards and livestock are out of scope.

## Scope and method

- Read-only grounding in non-test `lat.md` docs (especially [[lat.md/community-welfare#Community and welfare#Cooperatives]], [[lat.md/marketing-channels#Marketing channels#Specialty contracts]], [[lat.md/finance#Ledger]], [[lat.md/finance-night#Night finance internals#Transfers and compliance]], [[lat.md/scoring#Scoring and benchmark#NAV and outcomes]], [[lat.md/tool-domains#Tool domains#Registry groups]], [[lat.md/agent-readiness]]) plus root `README.md`; excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`.
- Every section-4 symbol was opened in current source and traced to callers: `patronageSplitCents`/`PATRONAGE_CASH_PCT`/`coopEquityValueCents` (`src/farmbench/engine/coop.ts:14,70,131`), `patronageNight`/`taxableIncomeIncludingPatronageCents` (`src/farmbench/engine/finance/transfers-night.ts:48,29`), `settleDueCoopCapitalCalls`/`writeDownCoopFailure` (`src/farmbench/engine/coop-system.ts:277,388`), finance tools (`src/farmbench/tools/registry/finance.ts:1378-1873`), `deliver_to_coop` (`src/farmbench/tools/registry/community.ts:373`), `buildObservation` slice (`src/farmbench/engine/observe-views.ts:1083`).
- **Runtime probe: attempted, not completed.** Three fixed-seed `bun src/farmbench/cli.ts --help` attempts (working bun 1.3.14 at `/home/opencode/.npm/_cacache/_npx/60c3515df86f25b1/node_modules/@oven/bun-linux-x64-baseline/bin/bun`; `bun`/`tsx` are not on PATH) each aborted with `error: EIO reading ".../src/farmbench/cli/commands/<random>.ts"` before any tool call. Copying `src/` out of the mount also failed with EIO. No runtime result is claimed: every finding below is **source-verified** (definition + live-caller chain in current `src/`) or **artifact-verified** (`docs/reference/scripted-year-baseline.json`, `src/farmbench/runner/scripted.ts`). No live model provider was invoked.

## Verdict

**Partially ready.** The split, taxability, NAV haircut, Night posting, capital calls and failure write-down are genuinely wired into cash, ledger and state, and the earlier caller-override seam on `get_coop_equity` is fixed. Remaining gaps: the unpaid-check exposure is notice-only, due/pending amounts are not observable, and no committed seed-1 artifact exercises a co-op season.

## Document index

| Stage | Document | One-line status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Equity/cash readable and caller overrides rejected; no due projection. |
| 2. Split | [stage-2-split.md](stage-2-split.md) | `PATRONAGE_CASH_PCT` really pays 50/50 on both paths. |
| 3. NAV haircut | [stage-3-nav-haircut.md](stage-3-nav-haircut.md) | 15% haircut reaches NAV via the shared pricer. |
| 4. Night posting | [stage-4-night-posting.md](stage-4-night-posting.md) | Real cash + equity legs, once per year, taxable. |
| 5. Capital calls | [stage-5-capital-calls.md](stage-5-capital-calls.md) | Due calls remove real cash with deferral/default. |
| 6. Failure | [stage-6-failure.md](stage-6-failure.md) | Equity/NAV wiped; unpaid checks remain notice-only. |
| 7. Tools | [stage-7-tools.md](stage-7-tools.md) | All named tools registered and routed. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No co-op scenario in the reference year. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked F-01…F-05. |

## Cross-cutting facts

- Night order (`src/farmbench/engine/finance-system.ts:118-149`): `taxAuditNight` (`:126`), `patronageNight` (`:129`), `taxAuditNight` again (`:131`), `settlementSweepsNight` (`:143`). Lending pass (`lending-night.ts:114-117`) schedules and settles calls and failures.
- Patronage chain: `coopPatronageCents` (`coop-system.ts:45`) → `patronageSplitCents(total, PATRONAGE_CASH_PCT)` (`transfers-night.ts:67`) → ledger legs (`:94-135`) → state equity (`:74-80`). Delivery path: `deliver_to_coop` (`community.ts:593-669`) marks `patronizedBushels` to prevent double payment.
- Registry spread: `financeToolEntries` at `registry.ts:160`, `communityToolEntries` at `:194`.

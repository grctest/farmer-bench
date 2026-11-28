# The co-op patronage farmer — agentic readiness audit (v2, re-run)

Re-audit under one narrow lens: half cash / half equity patronage with a NAV haircut, capital calls and a failure write-down. The agent joins, delivers, collects patronage, pays a call and survives a failure, tracing cash, equity and NAV. Home life, succession, lender covenants, private forwards and livestock are out of scope.

## Grounding and evidence labels

- Design docs read: all non-test `lat.md/*.md` (excluded `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`), especially `lat.md/community-welfare.md#Cooperatives`, `lat.md/marketing-channels.md`, `lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/tool-domains.md`, plus root `README.md`.
- **source-verified** = definition plus live-caller chain opened in current `src/` this run.
- **runtime-probed** = fixed-seed `--seed 1` `farmbench play` dispatcher call observed this run (bun 1.4.5; earlier EIO mount defect is gone).
- **committed-artifact** = `docs/reference/scripted-year-baseline.json` / `src/farmbench/runner/scripted.ts` read this run.
- No live model provider invoked. No source, test, config, doc, prompt or golden artifact was modified.

## Verdict

**Partially ready.** The split, taxability, haircut, Night posting, capital calls and failure write-down are genuinely wired into ledger/state and reachable from the dispatcher. Four gaps remain: the unpaid-check exposure is notice-only, due/pending amounts are absent from observation, the design doc still calls settlement "not an agent tool", and no committed seed-1 scenario exercises a co-op season.

## Document index

| Stage | Document | Status |
|---|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Equity/cash/haircut readable; forged caller args rejected (runtime-probed); no due projection. |
| 2. Split | [stage-2-split.md](stage-2-split.md) | `PATRONAGE_CASH_PCT` really pays 50/50 on both live paths. |
| 3. NAV haircut | [stage-3-nav-haircut.md](stage-3-nav-haircut.md) | 15% haircut reaches NAV via the shared pricer. |
| 4. Night posting | [stage-4-night-posting.md](stage-4-night-posting.md) | Real cash + equity ledger legs, once per year, taxable. |
| 5. Capital calls | [stage-5-capital-calls.md](stage-5-capital-calls.md) | Due calls remove real cash, with deferral/default. |
| 6. Failure | [stage-6-failure.md](stage-6-failure.md) | Equity/NAV wiped; unpaid checks remain notice-only. |
| 7. Tools | [stage-7-tools.md](stage-7-tools.md) | All named tools registered and dispatcher-reachable. |
| 8. Settlement and evidence | [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | No co-op scenario in the reference year. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | 4 open findings + 1 resolved. |

## Cross-cutting facts (all source-verified)

- Night order (`src/farmbench/engine/finance-system.ts:118-149`): `patronageNight` (`:129`) runs before the final-night `taxAuditNight` (`:131`) so day-365 patronage cash is in measured income.
- Lending pass (`src/farmbench/engine/finance/lending-night.ts:113-117`): schedule call → settle call → schedule failure → write down failure.
- Patronage chain: `coopPatronageCents` (`coop-system.ts:45`) → `patronageSplitCents(total, PATRONAGE_CASH_PCT)` (`transfers-night.ts:65-67`) → ledger legs (`:94-135`) → state equity (`:74-80`).
- Delivery path: `deliver_to_coop` (`tools/registry/community.ts:593`) marks `patronizedBushels` so a bushel cannot be paid twice.
- Registry: `financeToolEntries` at `tools/registry.ts:160`; `communityToolEntries` at `:194`.

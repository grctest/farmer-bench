# Stage 6 — Failure

**Works (source-verified).** `writeDownCoopFailure` (`src/farmbench/engine/coop-system.ts:388-475`) is a live Night caller (`src/farmbench/engine/finance/lending-night.ts:26,117`). Given a recorded `coop_failure:<year>` application and only once per year (`COOP_FAILURE_WRITTEN_PREFIX`), it:

- Computes `exposure = coopFailureExposure({equityCents, unpaidCheckCents})` (`coop-system.ts:403-407`; helper `coop.ts:216-232`), including the unpaid-check leg.
- Posts a balanced ledger entry debiting `losses` and crediting `coop_equity` for the full ledger asset balance (`:412-435`), so the stale asset cannot inflate NAV.
- Clears `equityCents`, `membershipShares`, records `failedYearIndex` (`:451-462`), and docks neighbour and counterparty standing by 15 (`:463-474`).

NAV therefore falls by the haircut-valued equity, which is the intended mechanic. `record_coop_failure` is exposed at `tools/registry/finance.ts:1709`.

**Broken / missing (finding F-01, LOW).** The `unpaidCheckExposedCents` leg is *notice-only*: `coopFailureExposure` computes it (`coop.ts:220-221`) and it is interpolated into the notice string at `coop-system.ts:447`, but no ledger entry debits `losses` / credits `receivables`, and `coop_unpaid_check_<year>` is never cleared. The agent sees the exposure number but neither cash nor a receivable moves for that leg.

**Fix.** In `writeDownCoopFailure`, post a second balanced entry `debit losses / credit receivables` for `exposure.unpaidCheckExposedCents` when positive, delete `coop_unpaid_check_<year>` from `programsState.funds`, and report the posted amount (not just the exposure) in the notice. Keep the one-write-down-per-year key so a repeated Night pass cannot double-post.

Grounding: `lat.md/community-welfare.md#Cooperatives`, `lat.md/finance.md`, `lat.md/scoring.md#NAV and outcomes`.

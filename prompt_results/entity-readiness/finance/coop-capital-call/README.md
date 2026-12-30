# Co-op capital call and default — FarmBench entity-readiness audit

Prompt: `prompts/plan-prompt/finance-13-coop-capital-call-and-default.md`
Re-derived from current source and `lat.md/` on 2026-12-29. No source, test, catalog, config or `lat.md/` file was modified.

## Overall verdict

**Partially functional**

- **Technical support: partial.** The instrument is exposed, size- and schedule-controlled from co-op state, and has a single ledger path for payment and default. The default leg (`applyCoopCallDefault`) exists and is correct in isolation, but the production Night chain never reaches it: an unpaid call defers forever.
- **Economic result: partial (source-verified).** A solvent member is charged 10% of standing equity on day 44 of the crop year via the engine-issued call. An insolvent member's call never defaults, so the published 5% equity write-down, 10-point standing loss and recoverable debt key are never realised. Scheduling a call early and paying it lets the engine issue the same call id again on day 30 of the same year, charging a second call.

## Evidence classes used

- `source-verified` — read from current `src/` and `lat.md/`. All conclusions in this pass are source-verified.
- `committed-artifact` — not used as current status.
- `runtime-probed` — **none**. No fixed-seed public-dispatcher probe was run (no explicit operator authorization).
- `historical` — prior report contents and prior finding ids (COOP-01..COOP-05) are treated as leads only and are cross-checked against current source.

## Audit persona (recorded; not executed)

- Seed: `entity-readiness-coop-capital-call` (source-level trace; not run).
- Ruleset: `realism_v1` (the only ruleset; `lat.md/architecture.md`).
- Opening scenario: `farm-year-1y` (`src/farmbench/runner/scenario-library.ts:78`, seed `scenario-farm-year`), difficulty standard, default observability.
- Horizon: 365 days / 4 phases per day / 1460 ticks.
- Perspective: a co-op member with one or more shares who sees the day-30 call, pays or defers within the published cap, and suffers the documented default if unpaid.

## Report contents

- [verification.md](verification.md) — anchor/symbol verification table, method, and what was not probed.
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings with exact fixes and positive/negative regression scenarios.
- [stage-1-identity-and-authority.md](stage-1-identity-and-authority.md) — day-30 engine issue from persisted membership.
- [stage-2-amount.md](stage-2-amount.md) — `COOP_CAPITAL_CALL_PCT` sizing, integer cents, call id.
- [stage-3-deferral.md](stage-3-deferral.md) — bounded deferral cap and the fourth-attempt path.
- [stage-4-payment.md](stage-4-payment.md) — one payment path, once-only close, duplicate no-op.
- [stage-5-default.md](stage-5-default.md) — equity write-down, debt key, standing dock, once-only guard.

## Stage verdicts at a glance

| Stage | Verdict | Evidence class |
|---|---|---|
| 1. Identity and authority | Functional | source-verified |
| 2. Amount | Functional | source-verified |
| 3. Deferral | Partially functional | source-verified |
| 4. Payment | Functional | source-verified |
| 5. Default | Not functional | source-verified |

## Prior-finding cross-check against current source

| Prior id | Prior claim | Current source check |
|---|---|---|
| COOP-01 | `coop_capital_call` required no outstanding call | Resolved: returns `NO_OUTSTANDING_CALL` (`src/farmbench/tools/registry/finance.ts:2381`). |
| COOP-02 | Second call per year could be stacked | Resolved for concurrently-scheduled calls: `CALL_ALREADY_SCHEDULED` (`finance.ts:2573`). Reopens after an early payment — see COOP-04 below. |
| COOP-03 | Deferral incomplete | Present: cap `3`, persisted per call id (`coop.ts:37,203`; `finance.ts:2401`). |
| COOP-04 | Deferral count/enabling tool unobserved | Still open: observation points at `pay_coop_call` for a non-defaulted call; deferral count not in observation or `get_coop_status`. See findings COOP-02/COOP-03. |
| COOP-05 | Day-365 deferral stranded | Resolved: deferral rolls into next year (`coop-system.ts:558-560`). |


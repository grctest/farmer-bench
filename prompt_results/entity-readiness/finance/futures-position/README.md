# Entity readiness audit — `futures position` (FarmBench individual-entity audit)

Source-first, read-only audit of `plan-prompt/finance-05-futures-position.md`. All writes are confined to this folder; no source, test, catalog, config, `lat.md/` or other audit folder was modified.

## Verdicts

| Scope | Verdict |
|---|---|
| Overall | **Partially functional** |
| Technical support | **Partially functional** — identity, opening, margin/P&L settlement, Night liquidation, observation and standing are live; two observation/deadline seams diverge from the settlement authority (FUT-01/02). |
| Economic viability | **Not verifiable (source-only)** — no fixed-seed dispatcher probe was run; no seed-specific profit claim is made. |

## Persona and evidence basis

- Fixed seed: `1` (recorded for evidence; **no dispatcher probe was run** — not authorized).
- Ruleset: `standard`; opening: shipped canonical `createRun` opening; horizon: one 365-day / 4-phase season, second-year behavior derived from source only.
- Persona: an agent reads published terms, posts one marked-to-market position, honours margin/covenant gates, closes or is liquidated once, and tracks standing. The instrument is financial state, not a hedging strategy.
- Evidence classes: **S** source-verified (current `src/farmbench/**`), **CA** committed-artifact (`lat.md/*.md`, `README.md`, `CHANGELOG.md`), **R** runtime-probed (none), **H** historical (not used for current status).
- Source-derived arithmetic can prove a wiring gap or an impossibility; it cannot prove a dispatcher path succeeds. No claim below is R.

## Stage index

| # | Stage | File | Bottom line |
|---|---|---|---|
| 1 | Identity and terms | `stage-01-identity-and-terms.md` | Constants and aliases live; observation floor diverges from settlement floor |
| 2 | Opening and eligibility | `stage-02-opening-and-eligibility.md` | `buy_futures` charges once, unique id, rejected opening posts nothing |
| 3 | Pricing and settlement math | `stage-03-pricing-and-settlement-math.md` | Balanced `max(0, margin+P&L)` posting, unpaid loss to `accounts_payable` |
| 4 | Nightly life and deadlines | `stage-04-nightly-life-and-deadlines.md` | Night margin enforcement live; cross-year expiry deadline blind spot |
| 5 | Cross-instrument gates | `stage-05-cross-instrument-gates.md` | Lien/covenant/insurance gates live at sale outlets; not at futures close |
| 6 | Reputation and standing | `stage-06-reputation-and-standing.md` | Standing moves floors from persisted score |
| 7 | Observation and alerts | `stage-07-observation-and-alerts.md` | Position disclosed; maintenance floor uses raw rate |
| 8 | Failure modes and recovery | `stage-08-failure-modes-and-recovery.md` | Specific codes, non-destructive rejections, no mint |
| 9 | Profit, invariants and repeatability | `stage-09-profit-invariants-and-repeatability.md` | Ledger/NAV survive tick; economics not probed |

- [Findings and fixes](findings-and-fixes.md) · [Verification](verification.md)

## Gates at a glance

| Gate | Result | Basis (S unless noted) |
|---|---|---|
| Exposed | Pass | one `buy_futures` and one `close_position` entry; `get_futures_positions` provider-visible read |
| Reachable | Pass | `markets` domain, `M/A/E`, cash margin gate, engine quote |
| Executed | Pass | dispatcher → handler → `postLedgerEntry` → Night `createMarketSystem` |
| Effective | Pass | margin debited once; P&L and AP post from persisted position |
| Observable and recoverable | Partial | deadline wall year-gated; readout floor not standing-aware |
| Settled and durable | Pass | balanced entries; `margin` in NAV via `scoring.ts#computeDetailedNav` |
| Repeatable and economical | Partial (not probed) | state persists; no fixed-seed season executed |

## Top findings

- **FUT-01 [Medium]** `get_futures_positions` reports `maintenanceFloorCents` with the raw 6% rate, ignoring `futuresMaintenanceFloorCents` standing uplift used at Night.
- **FUT-02 [Medium]** `namedDeadlines` publishes `futures_expiry:*` only when `expiryYearIndex === current yearIndex`; a next-year expiry is invisible until the boundary.
- **FUT-03 [Low]** Prompt-cited `_MAINTENANCE_MARGIN_RATE` / `_CARRY_BPS_PER_DAY` / `_CONVERGENCE_DAYS` are alias constants (live, no second definition) — recorded to prevent a false stale-symbol finding.

Evidence legend: **S** source-verified, **CA** committed-artifact, **R** runtime-probed, **H** historical. Every stage carries the full registry → schema → availability → handler → engine → Night → observation → ledger/NAV → invariants trace.

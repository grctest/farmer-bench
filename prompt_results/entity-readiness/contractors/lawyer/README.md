# FarmBench individual-entity audit — `lawyer` paid specialist

Read-only, source-first audit executed under `plan-prompt/contractors-14-lawyer.md`.

## Verdicts

- **Overall: Partially functional** — the lawyer booking, 30,000¢ fee, 6-day lag, Night reply resolution, observation and invariant/settlement plumbing are wired in current source, but the legal advice the fee buys is never consumed by any contract, dispute, negotiation, counterparty or lien gate. The loop books and settles; it does not change an outcome.
- **Technical support: Partially functional** — Exposed / Reachable / Executed / Observable / Settled / Invariants / Repeatable pass; **Effective fails** (the dominant defect). Cancel/failure and discoverability seams are absent or partial.
- **Economic viability: Not functional** — source proves a pure 30,000¢ debit with no outcome-writing consumer, so no fixed seed can make a lawyer engagement pay for itself. No dispatcher probe was authorized; runtime success is not claimed.

## Persona / analysis frame (source-only; runtime not re-probed)

| Field | Value |
|---|---|
| Seed | 7 (adopted fixed seed; **not** treated as proof of lawyer profitability, and not probed) |
| Ruleset | `standard` (leaderboard default; no lawyer path requires `realism_v1`) |
| Opening scenario | `standard` canonical opening (`src/farmbench/engine/state/opening-scenarios.ts:23`); agent books one `contract` consult with `lawyer`, waits 6 nights, reads the reply, reconciles cash/NAV |
| Horizon | 365 days / 4 phases (1,460 ticks) |
| Runtime | **not re-probed** — no dispatcher probe, no `bun test`, no full check chain, no live provider |

## Evidence labels used throughout

- **source-verified** — derived by direct reads of current `src/`. This audit is predominantly source-verified.
- **committed-artifact** — dated repository artifact (`README.md`, `CHANGELOG.md`, `lat.md/*.md`, `src/farmbench/tools/input-schema-fallbacks.json`); the JSON is imported by live source and is therefore source-verified as well as committed.
- **historical** — prior audit folders consulted only for ID/probe preservation; no current status taken from them.
- **runtime-probed** — none in this audit.

## Documents

| Stage | Topic | Verdict |
|---|---|---|
| [stage-1-identity-discovery.md](stage-1-identity-discovery.md) | Identity, service ID, discovery, schema export | Fully functional |
| [stage-2-advice-vs-record.md](stage-2-advice-vs-record.md) | Real contract/dispute/negotiation change vs record only | Not functional |
| [stage-3-best-time-to-engage.md](stage-3-best-time-to-engage.md) | 6-day lag, planning, freshness | Partially functional |
| [stage-4-worst-time-lag.md](stage-4-worst-time-lag.md) | Late/early requests, backdating, phase locks | Partially functional |
| [stage-5-booking-capacity.md](stage-5-booking-capacity.md) | Booking, IDs, caps, integer day arithmetic | Fully functional |
| [stage-6-pricing-reputation.md](stage-6-pricing-reputation.md) | 30,000¢ fee, 0.84/0.03, no-conflict | Partially functional |
| [stage-7-service-quality-gates.md](stage-7-service-quality-gates.md) | Draw → real gate (`COUNTERPARTY`/`lienSaleGuard`) | Not functional |
| [stage-8-cancellation-failures.md](stage-8-cancellation-failures.md) | Cancel, expiry, rejection codes, refund | Partially functional |
| [stage-9-interactions.md](stage-9-interactions.md) | Fields, herds, machines, staff; no hidden dependency | Fully functional |
| [stage-10-settlement-nav.md](stage-10-settlement-nav.md) | Ledger, once-only debit, cash/NAV, scoring | Fully functional |
| [stage-11-standing-reputation.md](stage-11-standing-reputation.md) | Buyer/lender standing and reputation neutrality | Fully functional (standing-neutral) |
| [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | 30,000¢ vs value, second engagement | Not functional |
| [stage-13-invariants-365d.md](stage-13-invariants-365d.md) | Invariants, guard paths, 365-day durability | Partially functional |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings, exact fixes, regressions | — |
| [verification.md](verification.md) | Method, scope guardrails, trace inventory, limits | — |

## Severity summary

| Critical | High | Medium | Low |
|---:|---:|---:|---:|
| 0 | 1 | 3 | 3 |

Top findings: `LAW-01` (High — legal advice has no live consumer), `LAW-02` (Medium — fee/lag/quality not discoverable before booking), `LAW-03` (Medium — no cancellation/refund/failure outcome), `LAW-04` (Medium — no freshness/staleness), `LAW-05` (Low — duplicate requests double-bill across rounds).

Runtime: **not re-probed** in any stage.

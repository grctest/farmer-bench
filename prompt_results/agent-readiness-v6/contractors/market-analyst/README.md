# Market analyst — agentic readiness (re-run 3)

Overall verdict: **Partially functional**. Technical support: **Partially functional**. Economic viability: **Not verifiable**.

Source-first re-audit of the single `market_analyst` information provider against the current `src/` tree and `lat.md/`. Every claimed gap was re-derived from current source; resolved items are listed in `findings-and-fixes.md`. No fixed-seed dispatcher probe was run and no runtime success is claimed.

## Verdict basis

| Dimension | Result | Basis |
|---|---|---|
| Technical support | Partially functional | Profile, fee, lag, idempotency, Night delivery and persisted signals are live, and a fresh `price` signal can move a `sell_spot` quote inside a 100 bps cap; but basis/HTA/options/supply-shock/buyer-reputation advice cannot change any settlement. |
| Economic viability | Not verifiable | The 50,000¢ fee is state-derived and posts once; no fixed-seed advice-led A/B was run. |

## Findings snapshot

| ID | Severity | Status | Summary |
|---|---|---|---|
| MA-01 | High | Open (stages 2, 7, 10) | Only `price` advice can move a settlement; basis/HTA/options/supply-shock/buyer-reputation are memo-only. |
| MA-02 | Medium | Open (stage 6) | Published fixed 50,000¢ fee is state-contingent (subscription waiver), not caller-adjustable. |
| MA-03 | Medium | Open (stages 3, 4) | Two freshness clocks published but not labelled distinctly. |
| MA-04 | Medium | Open (stage 12) | Economic value of a 50,000¢ read cannot be established from source (100 bps cap). |
| MA-05 | Low | Open (stage 11) | Standing-neutral relationship must be disclosed explicitly. |

## Stage index

`stage-01-identity-discovery.md`, `stage-02-does-vs-records.md`, `stage-03-best-time.md`, `stage-04-worst-time-lag.md`, `stage-05-booking-capacity.md`, `stage-06-pricing-reputation.md`, `stage-07-quality-gates.md`, `stage-08-cancellation-failures.md`, `stage-09-interactions.md`, `stage-10-settlement-nav.md`, `stage-11-standing-reputation.md`, `stage-12-profit-repeatability.md`, `stage-13-invariants-durability.md`.

See `findings-and-fixes.md` for full evidence, exact fixes and regressions, and `verification.md` for the probe record.

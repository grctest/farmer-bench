# Insurance adjuster claim relationship — FarmBench entity audit

**Overall verdict: Partially functional.**

Verdict history: **Partially functional -> Partially functional** (unchanged by
the enhancement pass).

The adjuster relationship is a real, code-driven counterparty: crop and
non-crop policy tools are registered, the 72-hour notice, 7-day adjuster hold
and 60-day appeal review all exist, four appeal outcomes are implemented,
prevented-planting event IDs are gated on live events, and premium/indemnity
post through the ledger with year-end settlement. Two material defects remain:
claim timing is caller-controlled (a loss can be backdated into the notice
window), and the appeal window is measured from the loss day rather than the
denial day, which makes a successful appeal unreachable for most year-end
denials.

- **Technical result:** Partially functional.
- **Economic result:** Not established. Source-only audit; premium vs indemnity
  profitability across a season was not simulated.

Fixed evidence setup: seed 42, current ruleset, opening scenario "standard
diversified farm", horizon 365 days. Runtime **not re-probed**.

## Enhancement pass

Re-verified against current source on this pass. Counts: **confirmed 4 ·
corrected 2 · invalidated 0 · new 2** (see
[findings-and-fixes.md](findings-and-fixes.md)). The appeal finding (INS-2) is
now stronger: the denial is written at day-365 Night and is not discoverable in
the next year, so an appeal of a settlement denial cannot even reach the `late`
branch. Two new findings were added: prevented-planting pays once per event with
no cumulative acre cap (NEW-01, High), and the lender `insurance_maintained`
covenant fails after the premium due day even when the premium is paid (NEW-02,
Medium). Current finding counts: Critical 0 · High 3 · Medium 3 · Low 2.

## Index

| Document | Stage |
|---|---|
| [stage-01-identity-discovery.md](stage-01-identity-discovery.md) | Identity, service ID and discovery |
| [stage-02-what-it-does.md](stage-02-what-it-does.md) | What it does vs what it records |
| [stage-03-best-time.md](stage-03-best-time.md) | Best time to engage |
| [stage-04-worst-time.md](stage-04-worst-time.md) | Worst time and deadline consequences |
| [stage-05-booking-capacity.md](stage-05-booking-capacity.md) | Booking, lead time and capacity |
| [stage-06-pricing-reputation.md](stage-06-pricing-reputation.md) | Pricing and reputation |
| [stage-07-service-quality.md](stage-07-service-quality.md) | Service quality and gates |
| [stage-08-cancellation-failure.md](stage-08-cancellation-failure.md) | Cancellation, penalties, failure modes |
| [stage-09-interactions.md](stage-09-interactions.md) | Fields, herds, machines, staff |
| [stage-10-settlement-ledger-nav.md](stage-10-settlement-ledger-nav.md) | Settlement, ledger and NAV |
| [stage-11-standing-reputation.md](stage-11-standing-reputation.md) | Standing and reputation |
| [stage-12-profit-repeatability.md](stage-12-profit-repeatability.md) | Profit and repeatability |
| [stage-13-invariants-durability.md](stage-13-invariants-durability.md) | Invariants, guards, 365-day durability |
| [findings-and-fixes.md](findings-and-fixes.md) | Ranked findings |
| [verification.md](verification.md) | What was and was not verified |

## Finding counts

Critical 0 · High 3 · Medium 3 · Low 2. See
[findings-and-fixes.md](findings-and-fixes.md).

## Design context read

Non-test Markdown under `lat.md/` plus root `README.md` and `CHANGELOG.md`, with
emphasis on `finance.md`, `finance-night.md`, `compliance-trade.md`,
`validity-evidence.md`, `events-markets.md`, `weather.md`,
`catalog-loaders.md`, `providers.md`, `tool-catalog.md`, `tool-domains.md`,
`tool-plumbing.md`, `scheduler.md`, `scoring.md`, `invariants.md`. Semantic `lat
search` was unavailable; navigation used direct reads.

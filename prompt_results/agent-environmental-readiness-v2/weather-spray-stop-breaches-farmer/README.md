# Weather spray-stop breaches farmer — audit index

Lens: rain and wind spray stops, breach pricing and drift physics over a full 365-day season, played only through the public tool surface.

Fixed setup: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime is **not re-probed** (no dispatcher/model probe authorized); every claim below is `source-verified` (file:line), `committed-artifact` or `historical`.

## Overall verdict: Partially functional

Original verdict -> enhanced verdict: **Partially functional -> Partially functional** (unchanged). Enhancement pass: 4 confirmed / 0 corrected / 0 invalidated / 1 new. Every original finding re-derived from current source; the new finding is a pair of exported T10 helpers with no caller.

The stop-rule and breach-pricing loop is real and settled, not advisory-only. A completed spray compares the field's seeded wind/rain against the ticket cutoff, records a `spray_drift` violation, routes a drift complaint, emits a `SPRAY_STOP_BREACH` notice and posts a rebook debit to the ledger. A mid-job pause also exists, but only when the order was created with a strict ticket policy. Two gaps keep the lens short of fully functional: post-spray rain washoff is computed by an uncalled helper, and one exported drift-term wrapper has no live caller.

- Technical result: stop rules, breach pricing, drift deposition and rainfast label gate are wired end to end. Post-spray washoff is not wired.
- Economic result: a breach costs cash (`SPRAY_STOP_COST_HOURS` × hourly cost) plus a standing debit and a violation that feeds the inspection lottery, so the year can punish a breach. The careful-vs-neglect delta was not re-probed at runtime.

## Stage documents

1. [Orientation](stage-1-orientation.md) — ticket, stop rules and drift terms are visible.
2. [Stop rules](stage-2-stop-rules.md) — `weatherForSprayStop` / `sprayStopBreach`.
3. [Breach pricing](stage-3-breach-pricing.md) — `priceSprayStopBreach`.
4. [Drift term](stage-4-drift-term.md) — `applySprayTicketDriftTerm` / `driftDepositionFactor`.
5. [Job wiring](stage-5-job-wiring.md) — stops inside the real spray loop.
6. [Rainfast](stage-6-rainfast.md) — `rainfastMet` and post-spray rain.
7. [Profit](stage-7-profit.md) — does obeying stops pay and breaching cost?

Findings: [findings-and-fixes.md](findings-and-fixes.md). Evidence: [verification.md](verification.md).

Design docs: `lat.md/compliance-trade.md`, `lat.md/weather.md`, `lat.md/tool-catalog.md`, `lat.md/tool-domains.md`.

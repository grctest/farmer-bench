# Weather-livestock-sale-logistics farmer — environmental readiness audit

Narrow-lens audit of FarmBench agentic readiness for a sale-logistics-focused livestock operator: an AI agent playing a full 365-day season through the public tool surface, timing animal sales to processor pickups, watching heavy rain and extreme heat for missed pickups, and accounting for resulting delays and discounts before confirming a sale.

Fixed-seed persona (`--seed 1`), public tools only, no live model provider.

## Verdict

**Pass with caveats.** (original verdict -> enhanced verdict: Pass with caveats -> Pass with caveats)

The sale-logistics loop is live and consequential end-to-end: weather is wired into the Night pickup outcome, a miss reschedules the receivable and cuts its amount, the receivable later settles to cash, and the sale tool mutates inventory, removes head and posts a balanced ledger entry. The main gaps are (1) the miss penalty shrinks a receivable without posting the difference to a loss, so the books overstate receivables and P&L never sees the discount; (2) the pickup-risk readout is a perfect oracle of due-day weather rather than the skill-limited forecast; (3) there is no pre-emptive reschedule action; and (4) heat/rain delay produces only a flat payment cut, not real carcass weight/quality discounts.

## Enhancement pass

Re-verified against current source (no runtime probe). 5 original findings -> 4 confirmed, 0 corrected, 1 invalidated (L3: `channel: 'processor'` now implies `schedulePickup` for every product), 2 new (NEW-01 fail-open pickup risk, NEW-02 no carcass weight/grade dock). See [findings-and-fixes.md](findings-and-fixes.md) and [verification.md](verification.md).

## Index

- [stage-1-orientation.md](stage-1-orientation.md) — weather forecast, sale-ready animals, pickup schedule and channel terms
- [stage-2-pickup-outcome.md](stage-2-pickup-outcome.md) — `processorPickupOutcome` under rain and heat
- [stage-3-delays.md](stage-3-delays.md) — missed pickups, rescheduling, timing settlement
- [stage-4-discounts.md](stage-4-discounts.md) — weight/quality discounts driven by weather delay
- [stage-5-sale-execution.md](stage-5-sale-execution.md) — `sellLivestockProduct`, inventory mutation and revenue settlement
- [stage-6-observation.md](stage-6-observation.md) — do pickup risk and discount signals surface in time
- [stage-7-profit.md](stage-7-profit.md) — does a fixed-seed year reward timing and punish misses
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with file/symbol fixes
- [verification.md](verification.md) — how this audit was produced and what remains unverified

## Severity summary

| Severity | Original | Enhanced |
| --- | --- | --- |
| Critical | 0 | 0 |
| High | 0 | 0 |
| Medium | 2 | 2 |
| Low | 3 | 4 |

L3 was invalidated (already fixed); NEW-01 and NEW-02 are new Lows.

## Design docs read

`lat.md/weather.md`, `lat.md/events-markets.md`, `lat.md/marketing-channels.md`, `lat.md/architecture.md`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, plus the repository `README.md`. Test, plans and deferred docs were excluded per the brief.

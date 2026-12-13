# Backdated-event ordering probe

Event-time audit: a late-reported or backdated disaster must be applied at its
effective tick without rewriting canonical history or paying twice.

## Verdict

**Partially functional.** The core event-time discipline is implemented and
source-verified: the filing tool anchors event, loss day, acres and documents;
the claim re-derives loss day and filed day from the persisted filing and
ignores caller days; a forged event id or a future loss day is rejected; the
claim itself dedupes per kind/event/field/year; and earlier snapshots and
ledger rows are append-only. Two recovery-cap seams remain open (a per-field cap
that can multiply one event's recovery, and an insurance indemnity settled after
the aid claim that is never reconciled into the shared cap), plus four
lower-severity ordering and readout issues.

## Evidence setup

- Seed: 1 (as suggested by the brief; runtime not re-probed).
- Ruleset: `realism_v1`. Opening: canonical standard. Horizon: 365 days.
- Runtime: **not re-probed**. No test suite, no check chain, no model provider.
  Evidence is `source-verified`.
- Docs read: `README.md` and the non-test `lat.md/*.md` pages, with
  `events-markets` (Events), `information-programs`, `finance-night` and
  `provenance-integrity` as the load-bearing ones.

## Filing paths covered

| Document | Path | Objective |
| --- | --- | --- |
| [01-event-time-eligibility.md](01-event-time-eligibility.md) | filing -> claim eligibility | 1. Effective tick |
| [02-late-and-refiling.md](02-late-and-refiling.md) | late filing, re-filing, dedupe | 2. Late but honest; 3. Re-filing |
| [03-no-history-rewrite.md](03-no-history-rewrite.md) | snapshots, notices, ledger | 4. No history rewrite |
| [04-no-stacking-insurance.md](04-no-stacking-insurance.md) | aid vs insurance indemnity | 5. No stacking |

## Findings

Critical 0, High 0, Medium 2, Low 4. See
[findings-and-fixes.md](findings-and-fixes.md) and
[verification.md](verification.md).

# Stage 6 — Advice and imagery

Question: are advice and imagery dated and flagged on the same schedule?

## What works

- Both use the same `InfoDate` algebra and inclusive expiry: advice reads expire 3 days after purchase (`ADVICE_FRESHNESS_DAYS`), signals 3 days after delivery (`ADVICE_SIGNAL_FRESHNESS_DAYS`), and imagery at the product revisit day (`profile.revisitDays`, 7 or 14). Both warn two days before expiry (`ADVICE_FRESHNESS_WARNING_DAYS`, `IMAGERY_EXPIRY_WARNING_DAYS`).
- Both alerts name an enabling tool and appear in the observation.

## What is broken or missing

- Advice carries two clocks (read `expiresAt` and decision `signalExpiry`); when lag is 3 days the read clock expires exactly at delivery, so the signalRef response can show an already-past `expiresAt` beside a live `signalExpiry` (F3).
- Imagery's warning is 2/7 or 2/14 of its life, advice's is 2/3 - the schedules share the warning constant, not a proportional rule.

## Evidence

- Source-verified: `info-advice.ts` lines 613–614 and 744–760; `market-advice.ts` lines 328–329, 402–408; `imagery.ts` lines 84–108, 195.

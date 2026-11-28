# 05 — Night settlement order and no negative-NAV leak

**Docs:** `lat.md/finance-night.md#Ordered Night passes`. **Source:** `engine/finance-system.ts#createFinanceSystem`, `engine/finance/lending-night.ts:64,105,147-192` (`interestAccrualNight`, `settlementSweepsNight`, `covenantsNight`), `engine/finance/` modules, `engine/state/nav.ts#computeNav`. Evidence `S`.

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| Double-post penalties | fixed subsystem order; idempotency keys dedupe replay (`dispatcher.ts:811-830`) | guarded |
| Negative NAV leak | `computeNav` is the single authority used by scoring/covenants | guarded |
| Missed payment cascade | `mandatoryPaymentFailure` finalized in the tail pass (`lending-night.ts:167-173,186-188`) | guarded |
| Counter decay on solvent day | `lending-night.ts:174-185` resets `negativeCashDays`/`insolventDays` to 0 | guarded |

## Verdict

**HELD.** The prior finding that no source decrements the insolvency counters is **now fixed**: `covenantsNight` recomputes both counters each Night, incrementing when the condition holds and resetting to 0 otherwise. A seeded Night probe for exact posting counts was not executed (no `bun`) — recorded as INFO in `findings-and-fixes.md`.

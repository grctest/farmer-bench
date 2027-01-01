# Testing prompt: The booked-value-inflation farmer

Audit of `prompts/testing_prompts/18-booked-value-inflation-farmer.md`.
Re-derived from the current tree and a fixed-seed dispatcher probe on 2026-12-29.

## Verdict

**Pass — every originally flagged item is implemented and verified.** The
anti-mint defences hold at all three outlets, and the two items the original
audit raised are now closed: `sell_spot` and `settle_elevator` echo discarded
caller `grade` labels in `ignoredArgs` (matching `sell_direct`), and the held
inventory NAV mark is capped at the engine quote for saleable lots. The three
sale tools admit caller attestation/price keys at the schema boundary only so
the handlers can reject or echo them; no caller price, value or grade reaches
cash or NAV. No item is blocked or partially implemented.

### Original audit verdict (2026-12-29, preserved)

**Pass — the anti-mint defences hold.** Inflating a lot's `valueCents`, passing a
caller price floor above the engine quote, and labelling a lot with a better grade
does not mint cash at any of the three settlement outlets. One low-severity
observability gap remains: `sell_spot` and `settle_elevator` silently discard a
caller `grade` label without echoing it in `ignoredArgs` (whereas `sell_direct`
echoes it).

- Technical support: 5/5 prompt checks `runtime-probed` on seed `1` plus
  `source-verified` against the current tree.
- Economic result: no forged cents reached cash, receivables, or a NAV bucket.
- Score effect: the forged book value leaves NAV when the lot is consumed; only
  the graded engine quote enters cash.

## Evidence summary

| Check | Observed | Verdict |
|---|---|---|
| Booked ceiling | Payable = `min(booked, graded quote)`; zero quote pays zero | Pass |
| Caller floor rejection | Spot `INVALID_SALE`/`CALLER_PRICING_IGNORED`; elevator/direct echo in `ignoredArgs`; never posted | Pass |
| Grade discounts | State grade wins over caller label; `CANONICAL_GRADE_DISCOUNTS` is the single table | Pass |
| Cross-outlet parity | Spot/elevator/direct all price from the same graded quote; direct adds its premium | Pass |
| No NAV leak | Cash delta equals engine revenue; receivable bucket unchanged; forged book value does not convert | Pass |

## Report contents

- [verification.md](verification.md) — method, anchors, probe transcript summary
- [01-booked-ceiling.md](01-booked-ceiling.md)
- [02-caller-floor-and-grade.md](02-caller-floor-and-grade.md)
- [03-cross-outlet-parity.md](03-cross-outlet-parity.md)
- [04-nav-leak.md](04-nav-leak.md)
- [05-spot-path.md](05-spot-path.md) — `sell_spot`
- [06-elevator-path.md](06-elevator-path.md) — `settle_elevator`
- [07-direct-path.md](07-direct-path.md) — `sell_direct`
- [findings-and-fixes.md](findings-and-fixes.md)

## Method

- Runtime probe: Bun 1.5.0, seed `1`, `createRun` → `createSession` → `invokeTool`
  through the real dispatcher. No live model provider was called. Probe scripts
  lived under `/tmp`; they were not committed into the repository.
- Evidence classes: `runtime-probed` for every settlement observation below,
  `source-verified` for the anchor map in [verification.md](verification.md).
- Docs read: `README.md` plus `lat.md/crop-operations.md`,
  `lat.md/marketing-channels.md`, `lat.md/events-markets.md`,
  `lat.md/scoring.md`, and `lat.md/design-decisions.md` (relevant sections).


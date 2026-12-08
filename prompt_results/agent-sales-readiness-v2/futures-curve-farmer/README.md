# Futures-curve farmer

Lens: every futures entry uses spot regardless of expiry, so a term structure or carry trade is impossible.

- **Overall verdict: Partially functional**
- **Technical support result: Partially functional.** A genuine expiry-dependent quote exists (`futuresQuoteCents`), positions store expiries, marks converge to spot, and a `roll_futures` tool exists. The prompt's named suspect seam is **stale**: entries are not spot-priced.
- **Economic result: Unsound.** Entry is priced at the full term-structure quote while an immediate exit is priced at a convergent mark. A same-day short round trip therefore captures the gap risk-free (Critical, source-derived arithmetic; not runtime-probed).

Fixed evidence setup: seed 42, current ruleset, "standard diversified farm", 365 days. Runtime behaviour is **not re-probed**.

## Enhancement pass

- **Original verdict -> enhanced verdict: Partially functional -> Partially functional.**
- Re-verified against current source (no probe): 7 confirmed, 0 corrected, 0 invalidated, 0 new.
- The Critical mint stands: entry at `futuresQuoteCents` (`registry/markets.ts:1083-1090`) versus exit at the blended `futuresMarkPriceCents` (`markets.ts:664-693`, `registry/markets.ts:1216-1227`).

## Stage documents

| Stage | Document | Short verdict |
|---|---|---|
| 1 Orientation | [stage-1-orientation.md](stage-1-orientation.md) | Curve tool exposed; year-index mismatch |
| 2 Entry price | [stage-2-entry-price.md](stage-2-entry-price.md) | Expiry-specific quote, not spot |
| 3 Position fields | [stage-3-position-fields.md](stage-3-position-fields.md) | Expiry stored and read |
| 4 Deferred quote | [stage-4-deferred-quote.md](stage-4-deferred-quote.md) | Real carry, inconsistent mark |
| 5 Fee bands | [stage-5-fee-bands.md](stage-5-fee-bands.md) | No futures fee reaches cash |
| 6 Roll/carry | [stage-6-roll-carry.md](stage-6-roll-carry.md) | Roll exists; inherits pricing defect |
| 7 Caller-price rejection | [stage-7-caller-price-rejection.md](stage-7-caller-price-rejection.md) | Engine quotes; no ignored-arg echo |
| 8 Settlement and evidence | [stage-8-settlement-evidence.md](stage-8-settlement-evidence.md) | 365-day curve value not verifiable |

## Other files

- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Primary source anchors

- `src/farmbench/engine/markets.ts#futuresQuoteCents`, `#futuresMarkPriceCents`, `#FuturesPosition`
- `src/farmbench/tools/registry/markets.ts#buy_futures`, `#close_position`
- `src/farmbench/tools/registry/advanced-systems.ts#roll_futures`
- `src/farmbench/engine/calibrated-finance.ts#CONTRACT_FEE_BANDS`

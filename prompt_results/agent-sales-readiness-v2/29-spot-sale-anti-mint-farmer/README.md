# Prompt 29 — the spot-sale anti-mint farmer (agent sales readiness v2)

Audit of FarmBench at `/workspace/farmer-bench` under one narrow lens: **caller-supplied prices are
rejected and the engine quote rules, so no spot-sale path may mint cash**. The persona is an AI agent
playing a full 365-day season on a fixed seed (`--seed 1`) through the public tool surface, listing
saleable lots, reading the live bid, calling `sell_spot` with identifiers and quantity only, and
reconciling the ledger.

## Verdict

**READY WITH CAVEATS.** The anti-mint invariant holds for price: no live path lets a caller assert
the spot price, `sell_spot` strips price keys from its provider schema and rejects them at the
handler, and `sellSpotLot` refuses to settle a caller price unless the caller passes
`priceIsStateDerived`, which every live caller derives from engine state. No active cash mint was
found.

The caveats are settlement-quality defects in the same loop: the tool-layer friction on `sell_spot`
re-charges the grade/book-value haircut as a bid/ask spread (can exceed the proceeds), the pre-sale
quote is not computed by the same chain the sale settles through, and buyer standing is booked
against a storage-structure id when no haul destination is ranked.

## Documents

| Stage | Document | Covers |
| --- | --- | --- |
| 1 | [01-orientation.md](01-orientation.md) | Observation and market reads: lot ids, grade, live bid |
| 2 | [02-tool-exposure.md](02-tool-exposure.md) | `sell_spot` registration, phase, dispatcher reachability |
| 3 | [03-parameter-rejection.md](03-parameter-rejection.md) | Caller `priceCents`/quote fields: strip vs reject |
| 4 | [04-engine-quote.md](04-engine-quote.md) | `sellSpotLot`, `spotQuoteForLot`, `counterpartySalePriceCents` |
| 5 | [05-friction.md](05-friction.md) | `spotSaleFrictionCents`: real cash or display only |
| 6 | [06-livestock-aliases.md](06-livestock-aliases.md) | `PRODUCT_PRICE_ARGS` and livestock sale aliases |
| 7 | [07-no-mint-invariant.md](07-no-mint-invariant.md) | Cash vs inventory vs receivables vs NAV transitions |
| 8 | [08-settlement-and-evidence.md](08-settlement-and-evidence.md) | Does the value land, and what evidence exists |
| — | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings with file/symbol fixes |

## Finding summary

| Id | Severity | One line |
| --- | --- | --- |
| F1 | High | `spotSaleFrictionCents` is called with bid=settled price, ask=pre-grade quote, so the grade/book haircut is charged a second time as "spread" |
| F2 | Medium-High | `get_spot_quote` / observation `spotQuoteCentsPerUnit` is not the chain `sell_spot` settles through (different multiplier order, standing authority, grade authority) |
| F13 | Medium (evidence) | No committed or fresh 365-day evidence of a spot-sale settlement: the reference year records zero harvested crop lots |
| F3 | Medium | Spot-sale buyer standing is recorded against `preflightLot.storageStructureId` (a bin), not the elevator, when delivery enforcement is off |
| F4 | Medium | `sellSpotLot`'s anti-mint clamp trusts a caller-asserted `priceIsStateDerived` boolean rather than a verified derivation |
| F5 | Medium-Low | `counterpartySalePriceCents` is published but has no live caller |
| F6 | Low-Medium | Saleable-lot observation reads `market.pricesCents[lot.productId]` without `marketCrop`, so `corn_early`/`winter_wheat` show a 1-cent quote |
| F15 | Low-Medium | The `saleableLots` slice is unfiltered inventory capped at four, advertising `sell_spot` for non-crop lots |
| F16 | Low-Medium | Spot settlement never checks the lot's booked unit against the quote unit; the guard helper is unused outside the flower path |
| F7 | Low | Saleable-lot observation shows the raw lot grade, not the effective/settlement grade |
| F8 | Low | `sell_spot`'s delivery-window-miss branch is unreachable (due day is stamped as today) |
| F9 | Low | `sell_spot` reports `priceCentsPerUnit` as a pre-settlement quote while other receipts report the settled unit price |
| F10 | Low | Partial-sale delivery-miss penalty is diluted by passing the whole lot quantity into per-unit penalty math |
| F11 | Low | The livestock product price denylist is hand-maintained and narrower than the validated argument vocabulary |
| F12 | Low | Caller-price rejection on `sell_spot` names the field but no enabling tool, and runs after standing/lien gates |
| F14 | Low | The sales-slice character budget prunes buyer terms before saleable lots |

## Evidence policy for this run

- The Bun test suite, golden tests and reference-year regeneration were **not** run; the operator
  forbids it for compute reasons.
- No fresh 365-day `--seed 1` dispatcher probe was executed. Every finding cites a file/symbol pair
  with its live-caller chain (or an explicit "no caller" grep result) as the prompt's deliverable rule
  allows.
- The only committed 365-day artifact was read read-only:
  `docs/reference/scripted-year-baseline.json` records three 365-day scripted attempts on seeds
  1–3 (all `completed`, all unprofitable, all with `harvestedCropLots: 0`). It is cited only where
  it is relevant, in [08-settlement-and-evidence.md](08-settlement-and-evidence.md).
- All `lat.md` non-test design docs plus `README.md` were read before any source tracing, as the
  prompt requires; `plans/`, `deferred/`, `lat.md/tests/**` and `lat.md/.cache/**` were not read.

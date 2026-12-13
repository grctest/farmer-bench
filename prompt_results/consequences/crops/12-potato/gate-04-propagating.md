# Gate 4 — Propagating (potato)

Verdict: **partial**.

## Trace tuple

- Public action: follow a solanaceous crop, skip blight sprays, store bruised/wet lots together,
  sell a sample lot.
- Handler: `crop-quality.ts#solanaceousSuccessorPressure` (`:2488`),
  `#rotationPathogenPressure` (`:1685`), `#potatoBlightPressure` (`:63`),
  `drying.ts#binMixingSpoilageShare`, `market-sale-paths.ts#settledLotPriceCents`.
- Engine mutation: rotation quality factor at planting; harvest `blightPressure` raised up to
  0.125 by a recent solanaceous predecessor (`crop-completion-harvest.ts:921-935`); shared-bin
  moisture spread; grade → price.
- Spread paths verified: predecessor → blight pressure → cure grade/storability; shared bin →
  neighbour lots; grade → cash.
- Persistence: `fieldHistory` (four seasons), lot grade/`storageQuality`, `plowRequiredNext`.
- Observation/recovery: spray window, cure forecast, protect clamp.
- Buyer gate: `settledLotPriceCents` + outlet matrix (advisory only at processor, PT-4).
- Ledger/NAV: sale price reduction; storage loss debit.
- Exact symbols: `solanaceousSuccessorPressure`, `binMixingSpoilageShare`.
- Evidence class: **source-verified**.

## Gaps

- The per-day blight pressure in agronomy counts only prior *potato* seasons
  (`agronomy.ts:1518-1521`), while harvest adds the broader solanaceous successor pressure. Both
  currently resolve to potato-only history, so the effect is the same today, but the two
  authorities can drift when another solanaceous crop is added (PT-5, Low).
- Outlet refusal does not propagate: the processor decision is reported, not enforced (PT-4).

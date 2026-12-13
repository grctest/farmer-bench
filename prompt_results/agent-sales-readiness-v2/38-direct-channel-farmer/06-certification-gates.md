# Stage 6 - Certification gates

Does a missing certification block the channel through the dispatcher, citing
the enabling tool?

## What works

- `sell_direct` checks `channel.requires_certification` against
  `activeCertifications` and returns `CERTIFICATION_REQUIRED` with
  `{channel, required}` (`src/farmbench/tools/registry/market-channels.ts:555-578`).
  `food_hub` declares `requires_certification: "local_csa"`
  (`src/farmbench/catalog/data/markets/markets.json:171`).
- The read model derives `gateSatisfied` from the same clock-derived
  `activeCertifications` authority (`src/farmbench/tools/registry/quotes.ts:301-304`,
  `336-348`), so a lapsed certification cannot read as satisfied.
- `local_csa` is a reachable one-season certification: 0 transition years, 12%
  premium, 10% audit probability, 800 cents/acre, one annual record
  (`src/farmbench/catalog/data/certifications/certifications.json:88-107`).
- The certification premium flows through `resolveCertificationSale`
  (`src/farmbench/engine/certifications.ts:978`) and is applied on top of the
  channel price (`market-channels.ts:1240-1243`), with record/audit gating
  (`certifications.ts:1046-1070`).

## What is broken or missing

- **The gate does not check crop coverage; the premium resolver does.**
  The gate only asks whether *some* active certification has the required id
  (`market-channels.ts:563-567`). `resolveCertificationSale` additionally
  filters by `certificationCoversCrop` (`certifications.ts:1005-1017`,
  `195-200`). `local_csa` covers pumpkin, potato, sunflower, corn, soybean,
  dry_bean, alfalfa, cover_mix and canola
  (`certifications.json:98-107`), while `food_hub` also accepts winter_wheat,
  oats, barley and others (`markets.json:154-166`). A food_hub sale of
  `winter_wheat` passes the gate with a local_csa certification but silently
  receives 0% certification premium.
- **The gate failure omits the enabling tool.** `CERTIFICATION_REQUIRED` data
  is `{channel, required}` (`market-channels.ts:570-575`); unlike other refusal
  envelopes in the same tool it does not name the tool that fixes it
  (compare `enablingTool: 'borrow_operating_line'` at `market-channels.ts:984`).
  The prompt's "citing the enabling tool" contract is not met for this code.
- **The gate is channel-wide, not per-crop.** It cannot distinguish a
  certification that covers the sold crop from one that does not; that is the
  same defect as the first bullet seen from the sale side.

## How to fix

1. In the gate (`market-channels.ts:557-578`) require
   `certificationCoversCrop(definition, crop)` in addition to the id match, and
   return `enablingTool: 'apply_certification'` (the certification registry
   tool) in the refusal payload.
2. If a channel is intentionally allowed to sell uncertified crops at zero
   premium, disclose that in the refusal/read (`certificationPremiumPct: 0`
   with `reason: 'certification does not cover crop'`) so it is not silent.
3. Add a catalog cross-check in `parseMarketCatalog`
   (`src/farmbench/catalog/markets.ts:29`) that a channel's
   `requires_certification` definition covers every `crop_id` the channel
   accepts, or explicitly allows the mismatch.

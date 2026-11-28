# Stage 3 — Standing and gate

Design intent: low standing must block or shrink a channel, not only show status.

Current source: `buyerStanding` (`apiary-quality.ts:457-499`) computes score/band/premium; `buyerChannelGate` (`:867-897`) returns `allowed`, `saleableLb`, `code` and `priceMultiplier = buyerStandingPriceMultiplier(band, premiumPct)` (`:891`). The live sale calls the gate at `registry-livestock-sales.ts:877` and refuses on `!allowed` (`:883-894`) or `saleableLb < quantity` (`:895-907`). A new authority, `derivedApiaryBuyerStanding(state)` (`specialty-contracts.ts:104`, re-exported `bees.ts:445`, called `:859`), selects the authoritative band from state so a caller declaration cannot upgrade it.

Runtime probe: `buyerStandingPriceMultiplier('preferred')=1.06`, `('reliable')=1.02`, `('watch')=1`, `('suspended')=0.85`.

Verdict: **works.** Standing changes price and capacity. [source-verified + runtime-probed]

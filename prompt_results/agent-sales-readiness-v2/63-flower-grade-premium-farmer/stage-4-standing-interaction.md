# Stage 4 — Standing interaction

**Stage verdict: works, but the prompt-named helper is advisory here.** **Evidence: source-verified.**

Intent: `lat.md/community-welfare.md#Community and welfare#Counterparty reputation`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with two standing scores; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent); committed proxy delta 8,947c seed 3 (**committed-artifact**) has no standing arms.
- Source symbols inspected: `engine/direct-channels.ts#directPremiumPct` (`:92-98`), `#directSalePriceCents` (`:101-112`), `#clampStanding` (`:208-210`); `tools/registry/market-channels.ts:728-729,928`; `engine/apiary-quality.ts#buyerStandingPriceMultiplier` (`:443`, honey-only callers at `:891` and `observe-views.ts:858`).

Standing scales the grade-adjusted bunch price through `directPremiumPct`; `buyerStandingPriceMultiplier` is the mis-cited honey helper (F-02).

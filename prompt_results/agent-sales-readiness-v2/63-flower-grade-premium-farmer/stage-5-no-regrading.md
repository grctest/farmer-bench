# Stage 5 — No regrading by caller

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/enterprise-economics.md#Enterprise economics#Chains and sale paths`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with `grade:'florist_a'` on a `florist_c` lot and a forged `premiumCents`; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source shows grade comes from `input.grade` populated from lot state (`market-sale-paths.ts:208-211`) and caller keys are echoed ignored (`market-channels.ts:691-699`; `markets-tool-sell-spot.ts:95`).
- Source symbols inspected: `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`); `engine/markets.ts#IGNORED_SALE_PRICE_ARGS` (`:118`); `tools/input-schema-fallbacks.ts:258`.

The engine derives grade and premium from state; no caller regrade seam remains on the live sale path.

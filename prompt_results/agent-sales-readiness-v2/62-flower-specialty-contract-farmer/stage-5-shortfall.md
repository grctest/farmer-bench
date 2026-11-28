# Stage 5 — Shortfall

**Stage verdict: works.** **Evidence: source-verified.**

Intent: `lat.md/marketing-channels.md#Marketing channels#Specialty contracts`.

- Probe command: `bun src/farmbench/cli.ts run --seed 1` with `quantity < committedQuantity`; fixed seed 1.
- Observed ledger delta: no fresh probe (Bun absent). Source path subtracts the shortfall before cash: `tools/registry/markets-specialty.ts:1401,1405-1410`; committed proxy delta 11,948c seed 3 is **committed-artifact** and not a shortfall arm.
- Source symbols inspected: `engine/specialty-contracts.ts#specialtyShortfallCents` (`:1034-1058`), `shortfallPenaltyCentsPerUnit: 15` at `:964`; `tools/registry/markets-specialty.ts:1401-1410`; `engine/market-sale-paths.ts#settledLotPriceCents` (`:205-290`).

A missed or short delivery produces a real cash haircut, not a notice-only warning.

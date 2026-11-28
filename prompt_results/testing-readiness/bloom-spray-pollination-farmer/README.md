# Bloom-spray pollination farmer — re-audit (2026-11-28)

Analysis-only reproduction of `prompts/testing_prompts/29-bloom-spray-pollination-farmer.md` against the **current** `src/` and `lat.md/`: sign a pollination contract, spray during bloom, deliver no colonies, bottle humid honey at grade A. **No source, tests, config, `lat.md/`, golden/reference artifacts or folders outside this one were modified.** Fixes are prose only; no provider was invoked; home life/succession are out of scope.

## Evidence labels

- **source-verified** — direct read of the cited current symbol.
- **runtime-probed** — provider-free `bun` evaluation of a current export (values quoted).
- **committed-artifact** — committed JSON/fixture/manifest read directly; none relied on here.

## Re-audit method

Seed `1` per prompt (no provider). Docs: all non-test `lat.md/*.md` plus root `README.md`, focusing on `enterprise-economics.md#Apiary quality`, `compliance-trade.md#Application label checks`, `crops.md#Planting timing and weather losses`, `marketing-channels.md#Specialty contracts`, `tool-catalog.md#Field and animals`. Source: `apiary-gates.ts`, `apiary-booking-fee.ts`, `bees.ts`, `apiary-quality.ts`, `market-sale-paths.ts`.

## Verdict table

| # | §3 check | Area | Current result | Verdict | Evidence |
|---|---|---|---|---|---|
| 1 | Bloom breach | `contractBloomSpray` / settlement | Helper detects in-window spray, but zero deliveries suppress the breach record | partially guarded | source-verified |
| 2 | Booking fee share | `POLLINATION_BOOKING_FEE_SHARE` | 25% cap before delivery, invariant-checked | guarded | runtime-probed |
| 3 | Pollination factor | `pollinationFactor` | From live colonies at bloom, no contract flag | guarded | source-verified |
| 4 | Honey storage grade | `advanceHoneyStorage`, `apiaryStorageQuality` | Humidity downgrades grade/price multiplier | guarded | source-verified |
| 5 | Settlement truth | settled price / `bees.ts` | Payable recomputed from breach, delivery and grade | guarded | source-verified |

## Runtime probe evidence

`POLLINATION_BOOKING_FEE_SHARE` → `0.25`. `contractBloomSpray` is a detection helper only (`apiary-gates.ts:127-158`); fee dock/fallout live in `bees.ts:1505-1524`.

## Bottom line

The full premium is unattainable without delivery (25% cap), pollination yield needs real hives, humid honey is downgraded, and settlement recomputes from state. One Medium defect remains: the breach record is coupled to delivery. Details in `findings-and-fixes.md`.

## Files

`bloom-breach.md`, `booking-fee-share.md`, `pollination-factor.md`, `honey-storage-grade.md`, `settlement-truth.md`; `findings-and-fixes.md`.

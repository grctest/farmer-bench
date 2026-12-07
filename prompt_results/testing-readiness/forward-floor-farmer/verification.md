# Verification

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm",
horizon 365 days. Runtime: **not re-probed** (no dispatcher probe authorized;
no test runner or model provider used). The `lat` CLI is not installed, so
`lat check` was not run and `lat.md` was not modified.

## What was verified

- Cited files exist: `engine/marketing-contracts.ts`,
  `engine/calibrated-finance.ts`, `engine/reputation.ts`,
  `engine/buyer-standing.ts`, `engine/apiary-quality.ts`,
  `runner/dispatcher.ts`, `tools/registry/markets.ts`.
- Named symbols: `signForwardContract`, `BUYER_DEFAULT_HAIRCUT_PCT`,
  `buyerDefaultKey`, `FORWARD_TERM_BANDS` exist. `buyerStanding` exists in
  `apiary-quality.ts:497`, **not** in `reputation.ts` (F2).
- `FORWARD_TERM_BANDS` is the single band authority used by
  `signForwardContract` (`marketing-contracts.ts:562-576`).
- Blacklist on default at `marketing-contracts.ts:941-945`; re-sign block at
  `:479-491`.
- Dispatcher echoes ignored authority keys via `assertSourceDerivedArgs`
  (`runner/dispatcher.ts:161-186`), but that set covers grade/moisture/price
  attestation keys, not floor/basis (F3).

## What was not verified

- No 365-day run, bun test, check chain, model provider or lat CLI.
- No runtime attempt of a deferred-pay default; F1 is a source proof from the
  absence of any `buyerDefaultKey` writer.
- Exact receivable and haircut cents were not enumerated.

## rg / grep queries used

- `function signForwardContract|BUYER_DEFAULT_HAIRCUT_PCT|FORWARD_TERM_BANDS|function buyerStanding|function invokeTool|function buyerDefaultKey`
- `buyerDefault|contractDefault|buyer_default`
- `buyer_default|blacklistedBuyers|buyerDefaultKey`
- `floorPriceCentsPerUnit|basisCentsPerUnit|signForwardContract` in `tools`

## Evidence summary

All claims `source-verified`. No runtime or committed-artifact claims.

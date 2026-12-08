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

## Enhancement pass

Re-verified against current source (no runtime, no `lat` CLI):

- **F1:** `src/farmbench/engine/marketing-contracts.ts:836-841` reads
  `buyerDefaultKey(contract.id)`; `:894-969` is the sole default branch.
  Repo-wide `buyer_default` grep: `clearBuyerDefaultMarkers` (`:301-313`),
  reads at `:837`/`observe-views.ts:1382-1388`, test seeds only
  (`tests/unit/fail-closed-evidence.test.ts:111`) - no production writer.
- **F2:** `src/farmbench/engine/reputation.ts` has no `buyerStanding`;
  `apiary-quality.ts:497` and `buyer-standing.ts:100,148` do.
- **F3:** `src/farmbench/tools/registry/markets.ts:551-552,586-593`;
  `marketing-contracts.ts:541-590`;
  `REJECTED_PRICE_ARG_KEYS` (`tools/input-schema-fallbacks.ts:332-342`) lacks
  floor/basis, so `assertSourceDerivedArgs` cannot echo them.
- Band authority unchanged: `src/farmbench/engine/calibrated-finance.ts:53-56`
  used at `marketing-contracts.ts:561-576`; blacklist/re-sign at
  `:479-491,941-945`.

Not re-verified: any 365-day run or a runtime deferred-pay default (no runtime
probe authorized); exact receivable cents.

Queries used: `buyerDefaultKey|buyer_default|BUYER_DEFAULT_HAIRCUT_PCT|clearBuyerDefaultMarkers`,
`buyerStanding|getBuyerStanding`, `floorPriceCentsPerUnit|basisCentsPerUnit`,
and targeted reads of the cited files.

Evidence classes: every enhancement claim is source-verified; runtime was not
re-probed.

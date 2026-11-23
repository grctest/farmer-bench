# Stage 3 — Fee bands

The calibrated `CONTRACT_FEE_BANDS` are not decorative: midpoint helpers turn the published roll and shortfall-cancellation bands into the default fees, and the registry tools charge those defaults to cash. The defect is narrow but real — the tools accept a caller-supplied fee that replaces the calibrated value, so "published fee" is a default rather than a rule.

## What works

- `CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`) publishes `htaLock 2–4`, `htaRoll 3–5`, `htaShortfallCancellation 10–15`, `basisLock 0–2`, `minimumPricePremium 15–30`¢/bu, `minimumPriceService 4`¢/bu and `deferredPayStorage 5`¢/bu/month, with source basis and tolerance (`:31-36`). [[lat.md/catalog-domains#Registers and realism data]]
- `htaRollFeeCentsPerBu()` (midpoint **4¢/bu**, `calibrated-finance.ts:55-61`) feeds `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU` (`src/farmbench/engine/marketing-contracts.ts:4`) and therefore `contractRollOutcome`'s default (`:990-991`). `htaShortfallCancellationFeeCentsPerBu()` (midpoint **12.5¢/bu**, `calibrated-finance.ts:63-69`) feeds `contractCancelOutcome`'s default (`marketing-contracts.ts:1037-1039`). [[lat.md/marketing-channels#Forward contracts and collections]]
- The bands are independently asserted by band tests (`tests/unit/engine/calibrated-finance.test.ts:12,47,53`) and consumed by the calibration report (`scripts/calibration-report.ts:19`).
- The default fee is **actually charged**: the roll tool posts `outcome.feeCents` to the ledger and recomputes `finance.cashCents` (`src/farmbench/tools/registry/advanced-systems.ts:920-948`), and the cancel tool embeds the default in `outcome.netCents` and posts that net to cash (`:1037-1044,1052-1093`). A zero/absent override takes the published path.

## What is broken or missing for an AI agent

- **F-02 — caller fee override bypasses the published band.** `roll_forward_contract` reads `numberArg(input, 'feeCentsPerUnit', 0)` and spreads it into `contractRollOutcome` whenever positive (`advanced-systems.ts:904,911`). `cancel_forward_contract` does the same with `cancelFeeCents` (`:1036,1043`). `numberArg` accepts any finite number (`src/farmbench/tools/registry-types.ts:291-298`), so a positive integer such as `1` (¢/bu) is honoured verbatim: a 10 bu roll pays 10¢ instead of the published 40¢. Unlike caller **prices**, caller **fees** are neither rejected nor reported in an `ignoredArgs` list (contrast the claim tool at `:1163-1165`).
- No read tool exposes the bands (Stage 1), so an agent cannot tell that it is underpaying; the returned `detail` string only says `rolled N units at 1c/u carry`.
- The other `CONTRACT_FEE_BANDS` entries (`htaLock`, `basisLock`, `minimumPricePremium/Service`, `deferredPayStorage`) are consumed by other helpers in the same module, but a separate dead constant — `MIN_PRICE_FEE_BPS = 150` (`marketing-contracts.ts:43`) — is named by the docs as pricing minimum-price terms and has no caller at all (cross-checked against the adjacent default/appeal audit). [[lat.md/marketing-channels#Forward contracts and collections]]

## How to fix

- Remove `feeCentsPerUnit` and `cancelFeeCents` from the two handlers (`advanced-systems.ts:904,911,1036,1043`) so `contractRollOutcome`/`contractCancelOutcome` always use the calibrated defaults; if an override is a legitimate negotiated feature, require an authorisation flag and echo the engine band plus a `feeOverrideApplied` notice.
- Add a `get_contract_fee_bands` read tool returning `CONTRACT_FEE_BANDS` and the two midpoint helpers, with an `enablingTool` hint for roll/cancel.
- Delete `MIN_PRICE_FEE_BPS` (`marketing-contracts.ts:43`) or bound the charged min-price premium/service sum by it, and correct the doc link.

## Evidence

Source-verified: `calibrated-finance.ts:31-45,55-69`; `marketing-contracts.ts:4,40,43,990-991,1037-1039`; `advanced-systems.ts:904,911,1036,1043,920-948,1052-1093`; `registry-types.ts:291-298`; `tests/unit/engine/calibrated-finance.test.ts:12,47,53`; `scripts/calibration-report.ts:19`. Runtime dispatcher probe unavailable (see folder README / F-08).

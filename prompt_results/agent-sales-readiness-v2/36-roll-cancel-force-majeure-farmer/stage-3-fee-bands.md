# Stage 3 — Fee bands

**Status: bands are consumed and charged; a mirrored menu exists.**

`CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37-45`) supplies midpoint helpers (`htaLockFeeCentsPerBu`, `htaRollFeeCentsPerBu`, `htaShortfallCancellationFeeCentsPerBu`, `basisLockFeeCentsPerBu`, `minimumPricePremiumCentsPerBu`, `minimumPriceServiceFeeCentsPerBu`, `deferredPayStorageFeeCentsPerMonth`) at `:55-125`. `marketing-contracts.ts:4` sets `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU = htaRollFeeCentsPerBu()`.

Live consumption:

- Roll: `contractRollOutcome` uses `CONTRACT_FEE_BANDS.htaRoll` bounds (`:1414`) and the published midpoint (`:1415`); a caller `feeCentsPerUnit` is honoured only inside 3–5c/u, otherwise `ignoredFeeOverride:true` (`:1418-1433`). The tool posts `outcome.feeCents` to cash (`advanced-systems.ts:1061-1087`).
- Cancel: `contractCancelOutcome` uses `CONTRACT_FEE_BANDS.htaShortfallCancellation` (`:1480`) and the midpoint helper (`:1481-1483`); caller `cancelFeeCents` is honoured only inside the band (`:1486-1500`). The tool posts the net gain/cost to cash (`advanced-systems.ts:1199-1240`).
- Signing: the same helpers bound min-price, HTA-lock, basis and deferred-storage fees (`marketing-contracts.ts:56-81,602-605`).

**Finding (low, source-verified):** `contractFeeBandMenu` (`marketing-contracts.ts:50-81`) mirrors `CONTRACT_FEE_BANDS` into a second published menu. An agent reading only that menu cannot tell which is authoritative. Fix: make `contractFeeBandMenu` a direct projection of `CONTRACT_FEE_BANDS` (single source) and note the owner in its doc comment.

Live-caller chain: `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37`) → midpoint helpers (`:55-125`) → `contractRollOutcome`/`contractCancelOutcome` (`marketing-contracts.ts:1414,1480`) → cash ledger (`advanced-systems.ts:1069,1201`). Source-verified, not runtime-probed.

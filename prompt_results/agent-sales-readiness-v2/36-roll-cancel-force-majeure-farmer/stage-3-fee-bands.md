# Stage 3 — Fee bands

Design intent: `finance#Ledger` requires published fee bands to be the single authority and to be charged to cash.

**Status: bands are consumed and charged; the mirrored-menu finding is resolved. (source-verified)**

`CONTRACT_FEE_BANDS` (`src/farmbench/engine/calibrated-finance.ts:37`) supplies midpoint helpers (`htaLockFeeCentsPerBu`, `htaRollFeeCentsPerBu`, `htaShortfallCancellationFeeCentsPerBu`, `basisLockFeeCentsPerBu`, `minimumPricePremiumCentsPerBu`, `minimumPriceServiceFeeCentsPerBu`, `deferredPayStorageFeeCentsPerMonth`) at `:55-125`. `marketing-contracts.ts:4` sets `DEFAULT_CONTRACT_ROLL_FEE_CENTS_PER_BU = htaRollFeeCentsPerBu()`.

Live consumption: roll uses `CONTRACT_FEE_BANDS.htaRoll` bounds (`:1414`) and midpoint (`:1415`) with an in-band caller override (`:1418-1433`), and posts `feeCents` to cash (`advanced-systems.ts:1061-1087`); cancel uses `CONTRACT_FEE_BANDS.htaShortfallCancellation` (`:1480-1483`) and posts the net (`:1199-1240`); signing bounds min-price/HTA/basis/deferred-storage fees (`:56-81,602-605`).

**Resolved finding (was F-02, now fixed):** `contractFeeBandMenu` (`marketing-contracts.ts:51-83`) is no longer a second hard-coded table — it is a projection of `CONTRACT_FEE_BANDS` through the midpoint helpers (`:56-82`). Single authority confirmed.

Live chain: `CONTRACT_FEE_BANDS` (`calibrated-finance.ts:37`) → midpoint helpers → `contractRollOutcome`/`contractCancelOutcome` (`:1414,1480`) → cash ledger (`advanced-systems.ts:1069,1201`).

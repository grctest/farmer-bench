# Stage 10 — Failure modes and recovery

**Stage verdict:** Partially functional. Most guards are specific and non-destructive, but caller-price at the florist tool is "ignored" rather than rejected, the demand cap is bypassable, the florist outlet omits the lien guard, and a partially sold lot corrupts its own value (FBE-01/FBE-05/FBE-06/FBE-07).

**Persona:** seed `1`, default ruleset, standard opening scenario, 365-day horizon. Runtime not re-probed. No guard was executed at runtime; outcomes below are derived from source control flow.

## Forced-guard matrix (source-derived)

| Forced condition | Code path | Rejection / behavior | Non-destructive? | Evidence |
|---|---|---|---|---|
| Caller-supplied `priceCents`/`price` on `settle_florist_demand` | `diversification.ts:619-625` | Arg listed in `ignoredArgs`; never affects `settledLotPriceCents` | Yes (settlement still source-priced) | source-verified |
| Caller-supplied `priceCentsPerUnit` on `sell_spot` | `markets.ts#sellSpotLot:1032-1039` | Reverts to authoritative quote unless engine-derived | Yes | source-verified |
| Wrong-crop bushel revenue | `market-sale-paths.ts#bushelOnlyLotBlock`, `markets.ts#marketPriceForLot` | `NON_BUSHEL_LOT` / price 0 on unit mismatch | Yes | source-verified |
| Labour with no hours / no worker / no PPE | `labor.ts#postFlowerCutLabour:280-318`, `crop-completion.ts:1518-1541` | `WORKER_NOT_EMPLOYED`/`PPE_REQUIRED`/`PREREQUISITE`/`OPERATOR_EXHAUSTED` notice; cut not settled | Yes | source-verified |
| Waived cooler cost | `infrastructure-assets.ts#postFlowerCoolerOperatingCost` | Nightly posting with `onceKey`; no caller cost arg exists | Yes | source-verified |
| Cull sold as grade a | `flower-quality.ts#persistedFlowerSaleGrade` + `flowerLotHoldingFailed` → cull; `settledLotPriceCents` uses cull haircut; `florist_direct` rejects cull, `flower_cull` accepts only cull | Grade truth from persisted snapshot; no caller label | Yes | source-verified |
| Demand exceeded | `settleFloristDemand:508-510` | `CAPACITY_EXCEEDED` with `enablingTool` | Yes — **but bypassable via other outlets** (FBE-01) | source-verified |
| Double sale | `settleFloristDemand:496-500` `onceKey`; `postLedgerEntry.onceKey`; invariant duplicate-key check | `ALREADY_SETTLED` / ledger short-circuit; no cash mint | Yes | source-verified |
| Lien-blocked sale | Other outlets: `SALE_REQUIRES_LIEN_RELEASE`; florist outlet: **no guard** | Inconsistent — FBE-06 | No at florist outlet | source-verified |
| Stale asset in NAV | `settleFloristDemand:583-613` leaves `valueCents` unchanged on partial sale | No rejection; NAV inventory inflated | No — FBE-07 | source-verified |

## Recovery / enabling tools

- `CAPACITY_EXCEEDED` → `hold_flowers`/`settle_florist_demand`; `COOLING_REQUIRED` → `build_structure`/`repair_structure`; `COOLER_FULL` → hold less or add capacity; `WORKER_NOT_EMPLOYED` → `hire_worker`; `PPE_REQUIRED` → `buy_ppe`; `SALE_REQUIRES_LIEN_RELEASE` → `pay_off_lien`/`release_lien`; `NON_BUSHEL_LOT`/`FLOWER_BUNCH_ONLY` → `sell_direct`.
- Public schema for `settle_florist_demand` does not expose the arguments needed to retry a demand settlement correctly (FBE-05).

## Exact source symbols

`flower-enterprise.ts#settleFloristDemand/#flowerLotMassPathRefusal/#disposeFlowerLot`, `diversification.ts:600-640`, `market-sale-paths.ts#bushelOnlyLotBlock/#settledLotPriceCents`, `labor.ts#postFlowerCutLabour/#assertWithholdingReconciled`, `infrastructure-assets.ts#flowerCoolingGate/#flowerCoolerCapacityGate`, `lender.ts#lienSaleStatusForLot`, `ledger.ts#postLedgerEntry`, `state/invariants-extra.ts:3215-3275`.

## Evidence matrix

| Claim | Evidence class |
|---|---|
| Guards are specific and mostly non-destructive | source-verified |
| No path mints cash from caller price | source-verified |
| Demand cap bypassable at direct outlets | source-verified (FBE-01) |
| Florist sale ignores liens | source-verified (FBE-06) |
| Partial sale corrupts lot value | source-verified (FBE-07) |

**Gates:** Exposed ⚠ (FBE-05) · Reachable ✓ · Executed ✓ · Effective ⚠ (FBE-01/FBE-06) · Observable ✓ · Settled ⚠ (FBE-07) · Repeatable ⚠.

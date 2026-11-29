# Findings and fixes — collateral → lien → rating → solvency (current source)

**source-verified** unless labeled. Seed 7, `standard`, opening with a real asset, an operating line and a lender consent path, 365-day horizon; no runtime success claimed.

## CLN-01 — Overdraft distress fee compounds nightly [High]

- **Evidence**: `engine/credit.ts#applyOverdraftDistress:529` requires `cashCents < 0`, `debtCents >= operatingLineCents` and `negativeCashDays >= OVERDRAFT_DISTRESS_DAYS` (3), then posts `OVERDRAFT_DISTRESS_FEE_CENTS` (10,000) to `fines`/`cash` (`:544-568`). There is no marker, stamp or guard preventing a second posting; `engine/finance/lending-night.ts:165` calls it on every night that the conditions hold. The rating write at `:569-576` is idempotent, but the fee is not.
- **Impact**: a farm in persistent distress is charged 10,000¢ every night indefinitely, driving cash further negative and accelerating the terminal `persistent_negative_cash` path faster than the documented one-time "forced-distress fee". This is a material economic penalty that contradicts "post once and survive the tick/year boundary".
- **Exact fix**: in `src/farmbench/engine/credit.ts#applyOverdraftDistress`, write a state-bound marker such as `distress_fee:<yearIndex>` (or a monotonic `lastDistressFeeAbsoluteDay` on finance state) and return `state` unchanged when the current year's marker exists; set it only after the ledger posting. Add the marker to `assertStateInvariants` so a duplicate cannot be injected.
- **Positive regression**: three consecutive distressed nights post exactly one 10,000¢ fee and one rating downgrade; the fourth night posts nothing further.
- **Negative regression**: a non-distressed farm, or a second call within the same year with the marker present, leaves cash unchanged and emits no `OVERDRAFT_DISTRESS` notice.

## CLN-02 — Released collateral keeps inflating borrowing base [Medium]

- **Evidence**: `tools/registry/finance-credit.ts#release_lien:805-808` records `recordLienRelease(applications, collateralId)` in `applications` but preserves `programsState.funds` verbatim. `engine/credit.ts#pledgedCollateralValueCents:738-748` sums every `collateral_value:` key with no check of pledge/release state.
- **Impact**: after a lien release (and sale), the old asset's stated value remains in the borrowing base, so `pledgedCollateralHeadroomCents` and `get_credit_status` overstate available credit until some later `pledge_collateral` call rebuilds funds via `deriveCollateralFunds`.
- **Exact fix**: in `release_lien`, build `funds` from `deriveCollateralFunds(state)` minus `collateralValueKey(collateralId)` (or call a `releaseCollateralFunds(state, collateralId)` helper); in `pledgedCollateralValueCents`, optionally accept the applications list and skip ids without an active pledge marker.
- **Positive regression**: after `release_lien`, `pledgedCollateralValueCents` no longer includes the released asset and headroom drops accordingly.
- **Negative regression**: pledging an unknown or already-released asset yields `UNKNOWN_COLLATERAL`/`NOT_PLEDGED` and no funds key.

## CLN-03 — Value sum trusts any funds key [Low]

- **Evidence**: `pledgedCollateralValueCents(funds)` filters on key prefix `collateral_value:` only (`credit.ts:742-747`); it does not verify that the id resolves to a live asset or an active pledge.
- **Impact**: a persisted/corrupt funds key could contribute headroom without a corresponding asset. Current writers (`pledge_collateral`, derived funds) are state-derived, so this is a defensive gap.
- **Exact fix**: validate each `collateral_value:` id against `resolveCollateralValueCents(state, id)` (or an applications pledge marker) inside the sum and ignore/flag unresolvable ids.
- **Positive regression**: a valid pledge contributes exactly its asset-derived value.
- **Negative regression**: a hand-injected `collateral_value:ghost` key contributes 0.

## Now-fixed / resolved

- Pledge value is asset-derived; caller-supplied `collateralValueCents` is ignored and disclosed (`finance-credit.ts:697-708`).
- `lienSaleGuard` is called across spot, market, elevator, machinery, structure, lease, specialty and Night outlets, and aliases forward to the canonical handler.
- `applyCreditRatingEvent` persists a single rating authority; defaults and overdraft both flow through it.
- Covenants and NAV share the ledger/asset basis; scoring is lien-agnostic by design (`lat.md/scoring.md`).
- Distress fee postings are balanced (no cash mint).

## Non-findings / verified-correct boundaries

`release_lien` correctly requires payoff first; `pay_off_lien` and `record_lien_release` aliases are provider-visible; each sale outlet refuses before posting. Runtime solvency outcomes and economics are **not verifiable** here.

# Verification

Verification run on 2026-12-29 against the current `src/`, `lat.md/` and test tree.

## Evidence classes

| Class | Meaning |
|---|---|
| `source-verified` | The symbol and its live-caller chain were read in the current source tree. |
| `runtime-probed` | Observed through the public dispatcher with fixed seed `1`, or an engine pass (`checkLenderCovenants`) invoked on dispatcher-produced state. |
| `test-verified` | The behaviour is asserted by a passing unit test in `tests/unit/engine/`. |
| `committed-artifact` | Read from the shipped seed-1 reference JSON in `docs/reference/`. |

## Probe

- Script: `probes/probe-collateral-lien.seed1.ts`
- Output: `probes/probe-collateral-lien.seed1.out`
- Command: `bun prompt_results/agent-extra-readiness/integrity/collateral-lien-sale-guard/probes/probe-collateral-lien.seed1.ts`
- Fixed seed: `1`

### Probe stages and observed results

| Stage | Observation |
|---|---|
| Orientation | `get_lender_status` on a fresh seed-1 run returns `borrowingBaseCents`, `covenants`, `covenantInputs`, `nextCovenantCheckDay: 306` and an empty `pledgedCollateral`. |
| Pledge | `record_warehouse_receipt {lotId: L-001}` → `OK` (`warehouse_receipt:L-001`, value 120000 c). `pledge_collateral {collateralId: L-001}` → `OK`, `collateralValueCents: 120000`, `borrowingHeadroomCents: 72000`. |
| Pledge readout | `get_lender_status` → `pledgedCollateral: [{collateralId: 'L-001', valueCents: 120000, lienRelease: false, lienPayoff: false, pledged: true}]`; `pledgedCollateralIds: ['L-001']`. |
| Sale probe | `sell_product {product: 'diesel', quantity: 10}` → rejected `SALE_REQUIRES_LIEN_RELEASE`, `data.lotId: 'L-001'`, `reason: 'lender is co-payee on pledged proceeds'`; cash unchanged at 10000000. |
| Release before payoff | `release_lien {collateralId: 'L-001'}` → refused `PAYOFF_REQUIRED` (payoff artifact required). |
| Payoff | `pay_off_lien {collateralId: 'L-001'}` → `OK` with a zero operating-line principal (no debt); payoff artifact recorded; `get_lender_status` then reports `lienPayoff: true`, `payoffReadyIds: ['L-001']`. |
| Release | `release_lien {collateralId: 'L-001'}` → `OK`, `released: true`; `get_lender_status` reports `lienRelease: true`, `releasedLienIds: ['L-001']`. |
| Retry sale | `sell_product {product: 'diesel', quantity: 10}` → `NOT_FOUND` (diesel is not a `sell_product` catalog product); it is no longer refused with `SALE_REQUIRES_LIEN_RELEASE`. |
| Covenant check (day 306) | Engine harness `checkLenderCovenants` on the dispatcher-produced state at day 306 detects `insurance_maintained` breach; posts `POST-000002` `Covenant waiver request (0)` with debit `professional_fees` 25000 c / credit `cash` 25000 c; `finance.cashCents` 10000000 → 9975000; ledger `cash` 9975000; `lender_spread_step_up_pts: 1`; `lender_cure_by:0:313`; `covenant_waiver:0` and `covenant_waiver:0:insurance_maintained`; `COVENANT_WAIVER` notice. `operatingLineRateBps` is 875 before and after (band clamp). |
| Covenant re-check (day 307) | Same breach in the cure window: cash delta 0, postings delta 0. |
| Past cure window (day 314) | `COVENANT_DEFAULT` notice and `covenant_default:0` marker; ledger balanced. |

## Source symbol anchors and live-caller chains

| Anchor | File / symbol present | Live caller chain |
|---|---|---|
| `src/farmbench/engine/lender.ts#lienSaleGuard` | yes (`lender.ts:912`) | `markets.ts:224`, `markets.ts:1208`, `markets.ts:1466` (`sell_product`), `markets-tool-sell-spot.ts:228`, `machinery.ts:1541/1547`, `machinery-auction.ts:164/331/647`, `structures.ts:258`, `leases.ts:1222`, `manure.ts:91`, `markets-specialty.ts:968`, `market-system.ts:1742`, `settlement-guard.ts:100`. |
| `src/farmbench/engine/lender.ts#lienSaleStatusForLot` | yes (`lender.ts:961`) | `market-channels.ts:747/800/857/1108`, `logistics.ts:1564`, `food-safety-residue-lab.ts:556`, `value-added-processing.ts:988/1421`, `postharvest.ts:542/843`, `perennial-blocks.ts:1181/1352`. |
| `src/farmbench/engine/lender.ts#checkLenderCovenants` | yes (`lender.ts:1177`) | `src/farmbench/engine/finance/lending-night.ts:233` (`covenantsNight`) ← `finance-system.ts:190`. |
| `src/farmbench/engine/lender.ts#covenantRemedy` | yes (`lender.ts:580`) | `checkLenderCovenants` (`lender.ts:1261`); waiver fee posted via `postLedgerEntry` at `lender.ts:1270`. |
| `src/farmbench/engine/lender.ts#recordCollateralPledge` | yes (`lender.ts:680`) | `finance-credit.ts:1048` (`pledge_collateral`) and `finance.ts:1052` (scheduled disbursement pledge). |
| `src/farmbench/engine/lender.ts#recordLienRelease` | yes (`lender.ts:862`) | `finance-credit.ts:1156` (`release_lien`). |
| `src/farmbench/engine/lender.ts#covenantResults` | yes (`lender.ts:509`) | `checkLenderCovenants`, `get_lender_status` (`finance.ts:1572`). |
| `src/farmbench/engine/lender.ts#lenderPackageStatus` | yes (`lender.ts:118`) | `file_lender_package` (`finance-credit.ts:863`), `get_lender_status`. |
| `src/farmbench/engine/lender.ts#lenderReviewWindowOpen` | yes (`lender.ts:131`) | `file_lender_package` (`finance-credit.ts:864`), `get_lender_status`. |
| `src/farmbench/engine/lender.ts#fishLienSaleGuard` | yes (`lender.ts:992`) | `crop-animal-expansion.ts:696`, `animal-enterprises.ts:1653`. |
| `src/farmbench/engine/credit.ts#pledgedCollateralValueCents` | yes | `credit.ts:1026`, `finance-credit.ts:1042`. |
| `src/farmbench/engine/lender.ts#eligibleCollateralCents` | yes | `lender.ts:367`. |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | `lender.ts:1270` (waiver fee posting). |
| `src/farmbench/engine/finance/lending-night.ts#operatingLineRateBps` | yes | `interestAccrualNight` (`lending-night.ts:100`); reads `lender_spread_step_up_pts` set at `lender.ts:1313`. |

## Dead or weakly wired helpers found

| Symbol | Status |
|---|---|
| `src/farmbench/engine/transaction-friction.ts#LIEN_LOCK_MODE` / `#describeLienLock` | No runtime caller; only `tests/unit/engine/storage-transaction-depth.test.ts` reads it. `memo_only` has no code path: no default-settlement lien memo exists anywhere. |
| `src/farmbench/engine/covenant-markers.ts#COVENANT_COLLATERAL_SALE_MARKER` | The string `collateral_sold_without_consent` is never written by any production file (only read by `covenantInputsFromState`, removed by `recordLienRelease`, and set by a unit test). |
| `src/farmbench/engine/lender.ts#recordLienRelease` | Clears *every* year's `COVENANT_COLLATERAL_SALE_MARKER` when any single lien is released (cross-year over-clear). |

## Tests run

| Command | Result |
|---|---|
| `bun test tests/unit/engine/p1-lien-covenants.test.ts tests/unit/engine/enh-lien-outlets.test.ts tests/unit/engine/enh-lien-sale-gate.test.ts tests/unit/engine/covenant-marker-cure.test.ts` | 19 pass / 0 fail (71 expect calls) |

Tests cover: pledged machine/land/grain refused, every sale path sharing the gate (`direct`, `livestock product`, `forced-sale disposal`, `elevator`), payoff→release clearing the block, and the three covenant inputs (capex, new debt, collateral sale) breaching when their markers are set.

## Limitations

- A complete 365-day live dispatcher year was not run: the simulator costs roughly 10 s per simulated day in this environment. Year-scale claims use source verification and the committed seed-1 reference artifact (`docs/reference/scripted-year-baseline.json`, `days: 365`, seed 1 `outcome: completed`, `terminalNavCents: 12064668`, `finalHash 362bcd64…`); that artifact does not exercise pledge/covenant tools.
- The covenant pricing stage was exercised with the engine helper `checkLenderCovenants` on dispatcher-produced state (day force-set to the published `COVENANT_CHECK_DAY`), because waiting 305 live days is impractical. No finance, ledger or application marker was patched by hand.
- The probe uses the seed-1 starter inventory lot `L-001` (diesel) as the pledgeable asset; a harvested grain lot behaves identically through `lienSaleStatusForLot` per the passing `enh-lien-sale-gate` tests.

---

## Remediation verification (post-fix)

Re-verified on the current tree after implementing the findings. No full-suite, type-check or
golden regeneration was run (per remediation scope).

| Command | Result |
|---|---|
| `bun test tests/unit/engine/collateral-lien-badges.test.ts` | 7 pass / 0 fail (new regression suite: inventory + storage lien badges, `lienLock`, crop-share covenant writer + memo, `trade_with_neighbour` guard, `settle_negotiated_sale` guard, rate step-up) |
| `bun test tests/unit/engine/covenant-marker-cure.test.ts tests/unit/engine/storage-transaction-depth.test.ts` | covenant-marker 5 pass (incl. new prior-year marker test); storage-transaction-depth 11 pass / 2 fail — the 2 `settle_elevator` failures are pre-existing (inconsistent `eveningSession` clock invariant: "state clock tick/day/phase dimensions disagree"), unrelated to this change |
| `bun test tests/unit/engine/p1-lien-covenants.test.ts tests/unit/engine/enh-lien-outlets.test.ts tests/unit/engine/enh-lien-sale-gate.test.ts` | 15 pass / 0 fail |
| `bun test tests/unit/engine/markets-lien-buyer-default.test.ts` | 15 pass / 0 fail |
| `bun test tests/lease-settlement.test.ts` | 7 pass / 0 fail |
| `bun test tests/unit/v6-finance-lease-insurance.test.ts` | 8 pass / 2 fail — pre-existing (FSA/CRP, operating-line repayment), unrelated |
| `bun test tests/unit/engine/v3-owned-fixes.test.ts` | 10 pass / 4 fail — pre-existing schema/lease creation failures, unrelated |
| `bun prompt_results/.../probes/probe-collateral-lien.seed1.ts` | exit 0; same stages as the 2026-12-29 audit, with `rateBpsAfter` now 975 (was 875) |
| `bun prompt_results/.../probes/probe-collateral-lien.seed1.v2.ts` | exit 0; `inventoryLienBadge.saleBlocked: true`, `lienLock.enforced: true`, `neighbourPledgedSale.code: SALE_REQUIRES_LIEN_RELEASE`, `cropSharePledgedSettlement.covenantMarkerWritten: true`, `stepUp 875 → 975`, `scopedLienRelease` both true |
| `bunx biome check <16 touched files>` | 0 errors, 12 pre-existing warnings (`noShadow`, non-null assertion) |
| `lat check` | 263 repo-wide pre-existing errors; no errors on the touched `lat.md/finance.md#Lender covenants and collateral` or `lat.md/engine-support.md` lines |

### Files changed by the remediation

- `src/farmbench/tools/registry/observe.ts` (`get_inventory` lien badge)
- `src/farmbench/tools/registry/observability.ts` (`get_storage_status` lien badge)
- `src/farmbench/engine/markets.ts` (`sellSpotLot` default-settlement lien memo)
- `src/farmbench/engine/transaction-friction.ts` (`describeLienLock` status/rationale)
- `src/farmbench/tools/registry/finance.ts` (`get_lender_status.lienLock`)
- `src/farmbench/engine/lease-engine.ts` (`settleDueCropShare` covenant marker)
- `src/farmbench/engine/lender.ts` (`recordLienRelease` year-scoped clear)
- `src/farmbench/tools/registry/finance-credit.ts` (`release_lien` passes crop year)
- `src/farmbench/engine/finance/lending-night.ts` (`operatingLineRateBps` step-up above the band)
- `src/farmbench/engine/calibrated-finance.ts` (`crisisMaxRatePct`)
- `src/farmbench/tools/registry/community.ts` (`trade_with_neighbour` lien guard)
- `src/farmbench/tools/registry/advanced-systems.ts` (`settle_negotiated_sale` lien guard)
- `lat.md/finance.md`, `lat.md/engine-support.md`
- `tests/unit/engine/collateral-lien-badges.test.ts` (new), `tests/unit/engine/covenant-marker-cure.test.ts`, `tests/unit/engine/storage-transaction-depth.test.ts`, `tests/lease-settlement.test.ts`
- `probes/probe-collateral-lien.seed1.v2.ts` + `.out`

### Limitations after remediation

- Golden/reference artifacts were not regenerated. A covenant breach after day 306 now charges a
  higher rate, and pledged-lot sale memos / crop-share deliveries carry lien state, so
  `docs/reference/scripted-year-baseline.json` (and any full-year reference recomputation) is
  stale; recompute on a machine with the full reference budget.
- No complete 365-day live dispatcher year was run (unchanged limitation).

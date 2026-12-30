# Findings and fixes

Severity-ranked findings for `prompts/extra-prompts/integrity/14-collateral-lien-sale-guard-farmer.md`, re-derived from the current tree and the fixed-seed probe on 2026-12-29.

The narrow guarantee works: pledged assets are blocked at every sale handler until a payoff-gated lien release, and a covenant breach posts a balanced ledger entry that changes cash. The findings below are the remaining seams that are advisory-only, dead, or hard to see.

---

## F1 — Medium — No read tool shows a lot-level lien badge, so the "lot badge" is not visible to an agent

**Observed (source-verified):**

- `get_inventory` (`src/farmbench/tools/registry/observe.ts:478`) returns the raw `state.inventory` rows with no pledge/lien field.
- `lienSaleStatusForLot` (`src/farmbench/engine/lender.ts:961`) is only called inside sale/refusal handlers (`market-channels.ts:747/800/857/1108`, `logistics.ts:1564`, `food-safety-residue-lab.ts:556`, `value-added-processing.ts:988/1421`, `postharvest.ts:542/843`, `perennial-blocks.ts:1181/1352`), never by a read-only tool.
- The docs (`lat.md/finance.md#Lender covenants and collateral`) say "the lot badge and the refusal cannot disagree", but no lot badge is published.

**Impact:** an agent has to call `get_lender_status` to learn which lots are pledged, and the inventory readout it gets by default makes a pledged lot look sellable.

**Fix:** in `src/farmbench/tools/registry/observe.ts#get_inventory` (and the storage status readout), map each lot to `{...lot, lien: lienSaleStatusForLot(state, lot.id)}` for the requested page. Add a regression test asserting `pledged: true` / `saleBlocked: true` after `pledge_collateral`.

---

## F2 — Medium — `LIEN_LOCK_MODE = 'memo_only'` and `describeLienLock` have no runtime caller; no default-settlement lien memo exists

**Observed (source-verified):**

- `src/farmbench/engine/transaction-friction.ts:362` defines `LIEN_LOCK_MODE = 'memo_only'`, and `describeLienLock` (`:365`) returns `{mode, enforced: false, rationale}`.
- `grep` over `src/` shows only the declaration and a unit test (`tests/unit/engine/storage-transaction-depth.test.ts:130`) read it; no production path writes a lien memo to the ledger on a default settlement.
- `lat.md/finance.md` states the memo governs default-settlement liens that have no pledge writer.

**Impact:** the documented fallback behaviour does not exist; the only lien enforcement is the hard block. The constant makes the docs read as if a memo-only path is active.

**Fix:** either implement the memo path (in the default-settlement posting that consumes a pledged lot, add a `pledge:<collateralId>` memo line or an application marker) or mark `LIEN_LOCK_MODE` as a design note and remove the claim in `lat.md/finance.md#Lender covenants and collateral`. Wire `describeLienLock` into `get_lender_status` so the status is observable if it stays.

---

## F3 — Medium — `no_collateral_sale_without_consent` covenant has no production writer

**Observed (source-verified):**

- `COVENANT_COLLATERAL_SALE_MARKER` (`src/farmbench/engine/covenant-markers.ts:31`) is read by `covenantInputsFromState` (`lender.ts:1163`) and cleared by `recordLienRelease` (`lender.ts:876`), but no production file ever calls `withCovenantMarker` with it. The only writer is a unit test (`tests/unit/engine/p1-lien-covenants.test.ts:103`).
- Because every sale outlet hard-blocks a pledged lot, the only plausible writer would be a forced/default disposal, but forced disposal also refuses pledged lots (`enh-lien-outlets` test).

**Impact:** the covenant is currently unreachable in a live run; the seven-covenant set is effectively six.

**Fix:** if a forced/default disposal path should be able to liquidate pledged collateral without consent, have that path call `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` when it moves a pledged lot; otherwise remove the covenant from `LENDER_COVENANTS` and `lat.md/finance.md#Lender covenants and collateral` so the published set matches the reachable checks.

---

## F4 — Low — `recordLienRelease` clears every year's collateral-sale covenant marker

**Observed (source-verified):**

- `src/farmbench/engine/lender.ts:875-887`: `recordLienRelease` filters out every entry equal to `COVENANT_COLLATERAL_SALE_MARKER` or starting `${COVENANT_COLLATERAL_SALE_MARKER}:`, regardless of the crop year or the collateral being released.

**Impact:** releasing one lien would erase a breach marker recorded for an unrelated collateral or a prior year, masking a covenant breach. Currently dormant only because F3 leaves the marker unwritten.

**Fix:** scope the clear to the current crop year, e.g. filter `entry !== covenantMarkerKey(COVENANT_COLLATERAL_SALE_MARKER, applicationsYear)` using the clock year, or leave the marker to the year-boundary reset in `checkLenderCovenants`. Add a test asserting a prior-year marker survives a release.

---

## F5 — Low — The covenant rate step-up is masked by the calibrated rate band on the seed-1 baseline

**Observed (runtime-probed):**

- After the day-306 breach `lender_spread_step_up_pts` is 1, and `operatingLineRateBps` reads it (`src/farmbench/engine/finance/lending-night.ts:75-97`).
- The probe measured `operatingLineRateBps` at **875 bps before and 875 bps after** the breach: `DEFAULT_PRIME_PCT` (8.0%) + rating/package spread + 1 pt already exceeds the `commercialOperating` band (7.75–8.75%, `src/farmbench/engine/calibrated-finance.ts:523-529`), so the clamp absorbs the step-up.

**Impact:** a breach changes cash only through the waiver fee; an agent watching interest sees no rate consequence.

**Fix:** either apply the step-up after the band clamp (add `stepUpPts` to the banded rate, capped at a published crisis maximum), or note in `lat.md/finance.md` that the step-up applies only while the line is below the band ceiling. Add a test that a breach raises the quoted rate when the pre-breach rate is below the ceiling.

---

## Non-findings (verified against the prompt's suspicions)

- **`sell_product` product-id lien check:** not present. `sell_product` loops every matching `saleLots` and calls `lienSaleGuard(..., saleLot.id)` (`src/farmbench/tools/registry/markets.ts:1466`); the probe blocked `L-001` with the correct lot id.
- **Advisory-only remedy:** not the case. `covenantRemedy` → `postLedgerEntry` → balanced `cash`/`professional_fees` posting → `finance.cashCents` sync (`lender.ts:1261-1316`); probe confirmed a 25,000 c cash decrease.
- **`checkLenderCovenants` without a caller:** not the case. Live chain `covenantsNight` (`lending-night.ts:233`) ← `finance-system.ts:190`.
- **Sales handler only emitting notices:** not the case. 15+ live `lienSaleGuard` / `lienSaleStatusForLot` call sites; 19 passing unit tests across `p1-lien-covenants`, `enh-lien-outlets`, `enh-lien-sale-gate`, `covenant-marker-cure`.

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

---

## Implementation status (remediation pass)

All findings below are implemented and verified against the current tree. Evidence is a passing
targeted unit test plus the post-fix fixed-seed probe
(`probes/probe-collateral-lien.seed1.v2.ts` → `probes/probe-collateral-lien.seed1.v2.out`), re-run
alongside the original `probes/probe-collateral-lien.seed1.ts`.

### F1 — Medium — Lot-level lien badge on read tools

**Status:** Implemented and verified.

- `src/farmbench/tools/registry/observe.ts#get_inventory` now maps every lot to
  `{...lot, lien: lienSaleStatusForLot(state, lot.id)}`.
- `src/farmbench/tools/registry/observability.ts#get_storage_status` adds the same `lien`
  badge to each grain/root/flower/produce lot row.
- Evidence:
  `tests/unit/engine/collateral-lien-badges.test.ts` →
  `get_inventory publishes the lien badge for a pledged lot`,
  `get_storage_status publishes the lien badge for a stored lot`;
  `probes/probe-collateral-lien.seed1.v2.out` → `inventoryLienBadge.saleBlocked: true`.

### F2 — Medium — Dead `describeLienLock` / no default-settlement lien memo

**Status:** Implemented and verified.

- `src/farmbench/engine/markets.ts#sellSpotLot` appends `[lien pledge:<lotId> active|released]`
  to the sale ledger memo when the consumed lot carries a pledge, so automatic/default
  settlements that reach the single settlement funnel record the encumbrance instead of moving
  pledged grain silently.
- `src/farmbench/engine/transaction-friction.ts#describeLienLock` now reports `enforced: true`
  with the real mechanism (hard block at sale tools, memo + covenant marker at automatic
  settlement); the stale "no pledge writer" rationale was replaced.
- `src/farmbench/tools/registry/finance.ts#get_lender_status` publishes `lienLock:
  describeLienLock()`.
- `lat.md/finance.md#Lender covenants and collateral` and `lat.md/engine-support.md` now describe
  the implemented behavior.
- Evidence: `tests/unit/engine/collateral-lien-badges.test.ts` →
  `get_lender_status publishes the lien-lock status`,
  `a Night crop-share delivery of a pledged lot marks the covenant and memos the lien`;
  `tests/unit/engine/storage-transaction-depth.test.ts` lien-lock contract updated;
  `probes/probe-collateral-lien.seed1.v2.out` → `lienLock.mode: "memo_only"`, `enforced: true`.

### F3 — Medium — `no_collateral_sale_without_consent` had no production writer

**Status:** Implemented and verified.

- `src/farmbench/engine/lease-engine.ts#settleDueCropShare` (the Night automatic settlement that
  can consume a pledged lot without a tool-layer lien gate) now calls
  `withCovenantMarker(state, COVENANT_COLLATERAL_SALE_MARKER)` when the delivered lot is pledged
  and unreleased. The covenant is now reachable in a live run.
- Evidence: `tests/unit/engine/collateral-lien-badges.test.ts` →
  `a Night crop-share delivery of a pledged lot marks the covenant and memos the lien`;
  `probes/probe-collateral-lien.seed1.v2.out` → `cropSharePledgedSettlement.covenantMarkerWritten: true`.
- Intentional behavior change: a crop-share delivery of a pledged lot still delivers (it is a
  lease obligation), but it now notes the lien in the ledger memo and records the covenant
  marker, so the breach is priced at the next lender check instead of disappearing.

### F4 — Low — `recordLienRelease` cleared every year's collateral-sale marker

**Status:** Implemented and verified.

- `src/farmbench/engine/lender.ts#recordLienRelease(applications, collateralId, yearIndex)` now
  clears only the current crop year's `collateral_sale` marker (plus the legacy unsuffixed key).
- `src/farmbench/tools/registry/finance-credit.ts#release_lien` passes `state.clock.yearIndex`.
- Evidence: `tests/unit/engine/covenant-marker-cure.test.ts` →
  `a lien release clears the current-year collateral-sale marker`,
  `a lien release in a later year keeps a prior-year collateral-sale marker`;
  `probes/probe-collateral-lien.seed1.v2.out` → `scopedLienRelease` both true.
- Intentional behavior change: `recordLienRelease` requires the releasing clock's crop year;
  `tests/lease-settlement.test.ts` updated to pass it.

### F5 — Low — Rate step-up masked by the calibrated band on the seed-1 baseline

**Status:** Implemented and verified.

- `src/farmbench/engine/calibrated-finance.ts#CALIBRATED_LENDERS.commercialOperating` adds the
  published crisis ceiling `crisisMaxRatePct: 10.75`.
- `src/farmbench/engine/finance/lending-night.ts#operatingLineRateBps` clamps the rating/package
  base rate to the normal band, then applies `lender_spread_step_up_pts` on top, capped at the
  crisis ceiling.
- Evidence: `tests/unit/engine/collateral-lien-badges.test.ts` →
  `a covenant-breach step-up raises the quoted operating-line rate`;
  original probe re-run → `rateBpsBefore: 875`, `rateBpsAfter: 975`;
  `probes/probe-collateral-lien.seed1.v2.out` → `stepUp.beforeBps: 875`, `afterBps: 975`.
- Intentional behavior change: a covenant breach now moves the charged/quoted operating-line
  rate even when the pre-breach rate sits at the band ceiling. This can change interest accrual
  after a breach, so the committed golden/reference artifact is stale (see below).

### N6 — Medium — `trade_with_neighbour` sold pledged lots with no lien guard (new)

**Status:** Implemented and verified.

- `src/farmbench/tools/registry/community.ts#trade_with_neighbour` now asks
  `lienSaleStatusForLot` and refuses a pledged lot with `SALE_REQUIRES_LIEN_RELEASE`.
- Evidence: `tests/unit/engine/collateral-lien-badges.test.ts` →
  `trade_with_neighbour refuses a pledged lot`;
  `probes/probe-collateral-lien.seed1.v2.out` → `neighbourPledgedSale.code: "SALE_REQUIRES_LIEN_RELEASE"`.

### N7 — Medium — `settle_negotiated_sale` sold pledged lots with no lien guard (new)

**Status:** Implemented and verified.

- `src/farmbench/tools/registry/advanced-systems.ts#settle_negotiated_sale` now refuses a
  pledged subject lot with `SALE_REQUIRES_LIEN_RELEASE` before settling.
- Evidence: `tests/unit/engine/collateral-lien-badges.test.ts` →
  `settle_negotiated_sale refuses a pledged subject lot`.

### Stale golden / reference artifacts (not regenerated)

- `docs/reference/scripted-year-baseline.json` (and any full-year recomputation) may differ
  because (a) a covenant breach now raises the charged operating-line rate past the band
  ceiling, and (b) pledged-lot sale memos and crop-share deliveries now carry the lien/covenant
  state. Per the remediation instructions, golden/reference artifacts were **not** regenerated;
  recompute them on a machine with the full reference budget.

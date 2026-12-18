# Gate 9 - Settled and durable

Prompt `06-sheep` | Seed `1` | Ruleset `standard` (prompt default; source `realism_v1`) |
Observability `full` | Detail `herd` (prompt default; source `individual`) |
Perturbation `baseline` | Difficulty `standard` | Stance `pragmatist` | Horizon 365/730.

Evidence: **source-verified**; **runtime-probed: none**; prior reports **historical**.

## Trace tuple

- **Public tool/action and schema**: mineral/feed/vet purchases and dosing, wool clip
  (`shear_wool`, `husbandry_task task=shear`), wool/lamb sale, cull, processing,
  predation disposal.
- **Registration and availability predicate**: as Gate 1.
- **Handler**: as Gate 1.
- **Engine mutation**: lots, head, treatments, herd value, inventory.
- **Scheduler/Night caller**: `src/farmbench/engine/finance-system.ts` Night passes
  (disposal compounding, inventory carry, settlement sweeps), processor pickup.
- **Persisted state**: ledger postings, inventory lots, herd value, `disposalCompoundedMovementIds`,
  `livestockEvasionFines`, residue fine markers.
- **Observation/alert**: `get_balance_sheet`, `get_nav_breakdown`, notices.
- **Recovery action**: file/dispose/treat.
- **Buyer/disposal gate**: as Gate 8.
- **Ledger/NAV settlement - verified legs**:
  - Mineral/feed/vet and chore costs post balanced entries through
    `src/farmbench/engine/ledger.ts#postLedgerEntry` with cash derived from the posted
    ledger (`accountBalanceCents(ledger,'cash')`).
  - Copper vet cost debits `veterinary` and credits `cash`
    (`src/farmbench/tools/livestock/registry-livestock-followups.ts`).
  - Lamb/cull/wool sales post through `livestockSaleBookValueEntries` (proceeds,
    inventory credit, livestock credit, loss, margin).
  - Predation deaths post `livestockWriteOffEntries`; disposal compounding posts
    `fines`/`cash`/`accounts_payable` via `payOrAccrue`.
  - `src/farmbench/engine/scoring.ts#computeNav` sums `finance.cashCents`, inventory lot
    values (0.85 haircut), herd `valueCents` (0.85), feed reserve value, structures,
    receivables and obligiations; `#forcedLiquidationNav` applies the liquidation
    haircuts.
  - Evasion fines are once-keyed (`livestockEvasionFineOnceKey`) and residue fines use
    `residueFineOnceKey` plus a persisted marker, so replay cannot double-post.
  - `disposalCompoundedMovementIds` is keyed per movement and per night
    (`DISP-<herd>-<movement>@<clockOrdinal>`), so a Night re-run is idempotent.
- **Ledger/NAV settlement - defective legs**:
  - **Wool clip mints an asset without a posting.** `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip`
    appends the `WOOL-<year>-<herd>` lot with `valueCents` but never touches the ledger.
    The `collect` path for other livestock products posts `inventory` debit /
    `livestock_sales` credit (`src/farmbench/tools/livestock/registry-livestock.ts`
    line 1792-1804). At sale, `livestockSaleBookValueEntries` credits `inventory` by the
    lot book value, so the ledger's inventory account is driven negative by a clip that
    was never debited. NAV (state-summed) rises by 0.85 x clip value at shear time while
    the books record nothing (F2).
  - **Second clip across the year boundary** (F1) repeats the same unposted mint.
- **Exact source symbol and evidence class**: symbols above are **source-verified**.

## Verdict

**PARTIAL.** Costs, live sales, processing, disposal and NAV readouts settle once and survive
snapshots/replay/year rollover, but the wool clip itself is not settled through the ledger
and can be minted twice across the year boundary.

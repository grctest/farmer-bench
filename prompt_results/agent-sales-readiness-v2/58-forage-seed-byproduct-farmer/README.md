# Prompt: The forage-seed-byproduct farmer

Audit report for `prompts/sales-prompts/58-forage-seed-byproduct-farmer.md`.
Re-derived from current `src/` and `lat.md/` on 2026-12-30 with fixed-seed
(`--seed 1`) dispatcher probes.

## Verdict

**Implemented and verified (2026-12-31), with one environment-blocked probe.**
The core hay value path is live and engine-authoritative:
`manage_forage action=test` revalues the lot, `sell_forage` settles at that
revalued engine quote (caller price ignored), the FORAGE_STORAGE provenance lot
is debited with the inventory row, and cash/`crop_sales` are posted. Seed has no
revenue path at all (buy-only, by design, correctly blocked). The byproduct
revenue path exists via `sell_bulk_lot` for `manure`/`straw-bedding`, and the
observation now advertises it on those rows.

All previously flagged defects are fixed and covered by regression tests:
RFV is surfaced on `v6.forage.lots` and saleable-lot rows; the hay saleable quote
matches the settled book-value-capped price; hay survives the 4-row slice;
`sell_forage_byproduct` renders and no longer promises a seed sale; `sell_bulk_lot`
refuses hay/silage and routes callers to `sell_forage`; hay rows advertise
`sell_forage`; `observation.forage` is exposed top-level; and the RFV lab fee is
calibrated to 800c. `sell_bulk_lot` was also given a dispatcher-callable schema
and handler surface. The only remaining item is F-7 (full 365-day season probe),
which is environment-blocked: a direct engine 4-phase day costs ~16.5 s, so a
365-day loop is ~25 min and was not run under the compute budget.

See [findings-and-fixes.md#Implementation status](findings-and-fixes.md#implementation-status)
for per-finding evidence.

## Evidence class summary

| Area | Evidence |
|---|---|
| `sell_forage` registry route, price authority, `/cash/crop_sales/` posting | `runtime-probed` (seed 1) |
| RFV test → lot revaluation → price change | `runtime-probed` (seed 1) |
| FORAGE_STORAGE provenance debit on sale | `runtime-probed` (seed 1) |
| Seed buy-only, no sale outlet | `runtime-probed` + `source-verified` |
| Byproduct sale (`sell_bulk_lot`) vs `sellLivestockProduct` | `runtime-probed` + `source-verified` |
| Observation surfacing of RFV / hay quotes | `runtime-probed` (seed 1) |
| Full 365-day season settlement | `blocked` (sleep cost ~6 s/day) |

## Report contents

- [01-orientation.md](01-orientation.md) — what `buildObservation` surfaces
- [02-storage.md](02-storage.md) — `FORAGE_STORAGE` lots and sale debits
- [03-rfv-test.md](03-rfv-test.md) — does tested RFV change the quote
- [04-forage-sale.md](04-forage-sale.md) — `sell_forage` quote authority
- [05-seed-path.md](05-seed-path.md) — seed is buy-only
- [06-byproduct-path.md](06-byproduct-path.md) — byproduct sale reality
- [07-settlement-ticket.md](07-settlement-ticket.md) — ledger posting
- [08-settlement-and-evidence.md](08-settlement-and-evidence.md) — season result
- [findings-and-fixes.md](findings-and-fixes.md) — ranked findings & fixes
- [verification.md](verification.md) — anchor / probe table
- [probes/](probes/) — pre-existing probes (untouched)

## Method

- Fixed seed `1`, real `createRun` + `invokeTool` dispatcher, no provider.
- All runtime probes were bounded to a handful of phases (no 365-day loop).
- Source anchors were resolved against the current tree.


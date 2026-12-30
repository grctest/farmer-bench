# Prompt: The forage-seed-byproduct farmer

Audit report for `prompts/sales-prompts/58-forage-seed-byproduct-farmer.md`.
Re-derived from current `src/` and `lat.md/` on 2026-12-30 with fixed-seed
(`--seed 1`) dispatcher probes.

## Verdict

**Partially working.** The core hay value path is live and engine-authoritative:
`manage_forage action=test` revalues the lot, `sell_forage` settles at that
revalued engine quote (caller price ignored), the FORAGE_STORAGE provenance lot
is debited with the inventory row, and cash/`crop_sales` are posted. Seed has no
revenue path at all (buy-only, by design, correctly blocked). The byproduct
revenue path exists, but not through `sellLivestockProduct` — it is
`sell_bulk_lot` for `manure`/`straw-bedding`.

Defects found: RFV is never surfaced in `buildObservation`; the observation's
hay `netQuoteCentsPerUnit` (18¢/kg) disagrees with the 12¢/kg actually payable;
`sell_bulk_lot` sells hay at flat catalog 18¢/kg ignoring RFV and leaving the
forage provenance lot stale; the `sell_forage_byproduct` opportunity is never
rendered; the full 365-day season could not be probed inside the time budget.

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


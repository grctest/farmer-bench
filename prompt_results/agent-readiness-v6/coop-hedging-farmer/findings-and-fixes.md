# Findings and fixes: co-op and price-hedging farmer

Fixed setup for every regression scenario: seed 42, `realism_v1`, standard diversified farm opening, 365-day horizon. Runtime: **not re-probed**.

## C-01 (Medium, source-verified)

- **File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts#settle_negotiated_sale` (`advanced-systems.ts:601`).
- **Why:** `const lotId = stringArg(input, 'lotId') || session.subjectId || ''` lets the caller settle a different inventory lot than the lot the negotiation was opened on. The agreed price is then checked against the substituted lot's mark (`advanced-systems.ts:621-635`), so the caller controls both sides of the subject identity. It is not a money mint because the price band still applies, but it breaks the "accepted-lot consumption" gate.
- **Exact fix:** derive `lotId` from `session.subjectId` only; reject a caller `lotId` that differs from the session subject (or list it in `ignoredArgs`). Same rule as the lease settlement, which refuses a caller `parcelId` override (`leases.ts:505`).
- **Positive regression:** open a negotiation on lot A, settle; assert lot A is consumed and a caller-supplied `lotId` for lot B is rejected or ignored with a reported `ignoredArgs`.
- **Negative regression:** settling an already-settled session returns `ALREADY_SETTLED` (`advanced-systems.ts:594-600`) and consumes nothing.
- **Re-verified:** `lotId = stringArg(input, 'lotId') || session.subjectId || ''`
  and the price band is checked against the substituted lot's mark
  (`advanced-systems.ts:601-635`) (source-verified). Still Medium.

## C-02 (Low, source-verified; prompt F21-03 reproduces)

- **File/symbol:** `src/farmbench/tools/registry/advanced-systems.ts#settle_negotiated_sale` (`advanced-systems.ts:606-609`).
- **Why:** when `acceptedOffer.quantity` is undefined, the quantity falls back to caller `quantity` (default: the whole lot). An accepted offer that did not persist a quantity therefore does not bind the sale size.
- **Exact fix:** require a persisted positive `acceptedOffer.quantity`; otherwise refuse with a specific code (e.g. `OFFER_QUANTITY_MISSING`). Do not read `quantity` from the caller at settlement.
- **Positive regression:** an accepted offer with quantity 100 sells exactly 100.
- **Negative regression:** an accepted offer without quantity rejects instead of selling `lot.quantity`.
- **Re-verified:** quantity falls back to `numberArg(input, 'quantity',
  lot.quantity)` when `acceptedOffer.quantity` is undefined or non-positive
  (`advanced-systems.ts:606-609`) (source-verified). Still Low.

## C-03 (Low, source-verified)

- **File/symbol:** design map references (`lat.md/agent-readiness.md`, `lat.md/remediation-state.md`, `lat.md/code-quality-improvements.md`, `lat.md/navigation.md`).
- **Why:** these documents do not exist under `lat.md/` (glob returned no files), so the prompt's implementation map is stale.
- **Exact fix:** point the map at the current files (`tool-catalog.md`, `tool-plumbing.md`, `agent-memory.md`) or restore the named documents.
- **Positive regression:** every named doc resolves.
- **Negative regression:** a missing doc is reported rather than silently ignored.
- **Re-verified:** a glob of `lat.md/*.md` (and recursive globs) finds no
  `agent-readiness.md`, `remediation-state.md`, `code-quality-improvements.md`
  or `navigation.md`; `agent-readiness.md` and `remediation-state.md` exist only
  under `latest_plans/archive/` (source-verified). Still Low.

## Enhancement pass summary

| ID | Disposition | Evidence |
| --- | --- | --- |
| C-01 | Confirmed (Medium) | `advanced-systems.ts:601-635` |
| C-02 | Confirmed (Low) | `advanced-systems.ts:606-609` |
| C-03 | Confirmed (Low) | `lat.md/*.md` glob; archive copies under `latest_plans/archive/` |

Counts: 3 confirmed, 0 corrected, 0 invalidated, 0 new. All proposed fixes are
valid as written; C-01 and C-02 should be fixed together in
`settle_negotiated_sale` (bind both the lot and the quantity to the accepted
session), and C-01's fix must not regress the `ALREADY_SETTLED` guard.

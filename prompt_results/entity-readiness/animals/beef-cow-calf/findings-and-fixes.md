# Findings and fixes — beef cow-calf (renewed analysis, 2026-11-30 current-source trace)

Every claim below is **source-verified** by direct reads of current `src/`; no runtime provider, dispatcher probe or full test suite was run. Severity per prompt §6; each remaining finding has an exact file/symbol fix and positive/negative regression scenarios.

## Still open in current source

## C-F2 — MEDIUM — No fixed-seed proof of in-run calving

**Finding.** `BREEDING_WINDOWS.cow` (450 d / BCS 2.5 / 283 d) and `advanceHerdGestation` are live via the Night tick; 283/343 days fit 365 arithmetically. No fixed-seed dispatcher probe was run showing a calving event before day 365 — a verification limit, not a proven engine defect.

**Fix.** Add a `--seed 1` regression breeding at day 1 with a recorded sire and assert a calving event before day 365 plus a differing terminal hash.

**Positive regression.** Calving occurs before day 365. **Negative regression.** Breeding below 450 d or BCS 2.5 is rejected with a specific code.

## C-F3 — LOW — Dystocia assistance consequences not runtime-probed

**Finding.** `livestock-husbandry.ts#dystociaAtCalving` and `manage_livestock action=parturition(assist)` are source-live, but no paired seeded run demonstrates assisted-vs-unassisted survival or a non-destructive failure code.

**Fix.** Add a paired fixed-seed probe asserting assisted survival and unassisted loss with a specific code.

**Positive regression.** An assisted event leaves cow and calf. **Negative regression.** Unassisted dystocia records loss without state corruption.

## C-F4 — LOW — No pre-sale calf grade exposed

**Finding.** `processorDeliveryAcceptance` derives calf/cull grades from persisted weight, condition and marbling EPD, and `get_cull_quote` (`tools/registry/quotes.ts:415`, backed by `cullQuoteForHerd`) publishes a state-derived cull class/price. No tool publishes a *pre-sale calf grade* before shipment.

**Fix.** Add a `calfGrade`/`calfQuote` field to `get_herd_status` derived from the same processor inputs, naming the enabling sale tool.

**Positive regression.** Quote matches persisted weight/EPD. **Negative regression.** Withdrawal/disease blocks the sale and the quote.

## C-F5 — LOW — Pasture vs barn manure flows not pinned by a tick assertion

**Finding.** `SPECIES_LIFECYCLE_BASELINES.beef_cow_calf.manureKgPerHeadPerDay = 25` matches the catalog, but no seeded assertion proves distinct pasture-deposition and confined-barn quantities persisting across a phase boundary.

**Fix.** Add a tick-level assertion for `head × 25` kg/day and separate barn/pasture ledger rows.

**Positive regression.** Quantity persists across the boundary. **Negative regression.** Setback/capacity violation rejected at application.

## Resolved since the prior audit

- **C-F1 (no THI/conception or early-embryonic-loss authority) — RESOLVED:** `livestock-breeding.ts#thiConceptionPenalty:329` is added inside `#gestationLossProbability:355`; `advanceHerdGestation:265` supplies day weather, bounded at 0.15.
- **Stale "dehorn/castrate/tag not distinct routine ids" — RESOLVED:** `ROUTINE_PROCEDURES` with `allowedSpecies` including `beef_cow_calf`.
- **Stale "no cull quote exposed" — RESOLVED:** State-derived `get_cull_quote` at `tools/registry/quotes.ts:415` (cull half resolved; calf half remains C-F4).
- **Procedure-adjusted sale pricing — RESOLVED:** `livestock-sale-gate.ts#procedureAdjustedSaleCents` is live in the livestock registry.

## Verified as current (not findings)

`giveColostrum` with a 2-day window, `BREEDING_WINDOWS` 450/BCS 2.5/283, genetics, growth curve, hay+mineral ration, ration switch penalty, heat intake and facility caps are live at source.

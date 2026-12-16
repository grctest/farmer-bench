# Findings and fixes: collateral → lien → rating → solvency

Evidence: source-verified. No runtime probe was run.

## F-01 (High) Two outlets dispose of pledged lots without the lien guard

- Where: `src/farmbench/tools/registry/community.ts#deliver_to_coop` (`:511-640`); the donation outlet (`donationOutletDecision`, `src/farmbench/engine/community.ts`) ; shared guard `src/farmbench/engine/lender.ts#lienSaleGuard` (`:832`).
- Why it matters: every other outlet refuses a pledged lot, but a co-op delivery or donation can consume it, so the pledge does not bind all sales.
- Fix: call `lienSaleStatusForLot(state, lot.id)` (or `lienSaleGuard`) at the top of both handlers and return its code/enabling tool before any inventory change.
- Positive regression: an unpledged lot delivers and donates normally.
- Negative regression: a pledged lot returns `SALE_REQUIRES_LIEN_RELEASE` with `pay_off_lien`/`release_lien` and inventory is unchanged.

## F-02 (Medium) Operating-line draw ignores the credit rating

- Where: `src/farmbench/engine/finance.ts#borrowOperatingLine` (`:274-300`).
- Why it matters: a downgrade or default changes interest but not the ability to draw, so the rating consequence is deferrable.
- Fix: gate the draw on `creditProductAvailable`/`creditDecision` with the persisted rating (or reduce the limit by the rating spread).
- Positive regression: an A-rated farm draws the full line.
- Negative regression: a D-rated farm is refused or capped with a specific reason.

## F-03 (Medium) C and D collapse into one standing band

- Where: `src/farmbench/engine/lender.ts#lenderStandingBand` (`:1242-1256`).
- Why it matters: a default rating (`D`) gets the same `STABLE` treatment as `C`.
- Fix: add a `D → RESTRICTED` (or `SUBSTANDARD`) band and consume it in the lending terms.
- Positive regression: A/B remain `STRONG`.
- Negative regression: `D` is worse than `C`.

## F-04 (Low) Distress fee accelerates the terminal outcome

- Where: `src/farmbench/engine/credit.ts#applyOverdraftDistress` (`:705-770`).
- Fix: disclose in the notice that the fee is charged before the bankruptcy gate, or check the gate before charging.
- Positive regression: a farm one day from the gate is not pushed over by the fee without a notice that says so.
- Negative regression: a solvent farm is unaffected.

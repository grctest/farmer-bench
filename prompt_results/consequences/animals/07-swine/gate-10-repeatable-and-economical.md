# Gate 10 — Repeatable and economical

**Verdict: pass with caveats (source-verified).**

## Repeatability

- The sow cycle repeats: `BREEDING_WINDOWS` sow `240` days / `2.5` condition / `114` gestation; `advanceHerdGestation` carries a fractional `litterAccumulator`, so repeated farrowings converge on the published litter size instead of rounding up each time. `lastFarrowing*` and `newbornHead` are persisted.
- Terminal state is reachable: sell/cull/depopulate to zero; the herd row is retired on empty removal.
- Records are bounded (care 20, movements 256, genetics 400, disease vaccination 5, incident history 8), so a long run trims rather than grows.
- Guard paths fail closed: sow cap clamp, `HOUSING_FULL`, `WRONG_SPECIES` for swine chores, `INSUFFICIENT_FUNDS`, slot-capacity refusal, sale-gate codes.
- `manage_livestock action:depopulate` requires an explicit count or `all:true` and refuses otherwise, leaving state unchanged (`livestock-reportable.ts#depopulationPlan`).

## Economics (source-derived, not measured)

- Pork sale: catalog `pork` base `75c/lb` × `gradeMultiplier(swineCarcassGrade)` × welfare premium; processing base `20000c/head` in the sheep branch is not used for swine (`markets.ts` swine branch prices the graded carcass). Feed is the four-component swine ration; manure handling is `1c/head/day` at Night.
- Support cost is separate from viability: feed, vet, pen cleaning, manure storage/compliance, and the sow capital. No profitability claim is made; no seeded run was executed and the grade helper's disagreement with the gate (F-SW-02) means a delivered price is only as good as the gate-first ordering.

## Multi-year memory

- Disease, quarantine, withdrawal, mortality debt and manure storage are ordinal-based and survive rollover. A replacement gilt bought later starts with her own clean record; the sold sow's record cannot be transferred.
- No silent year-boundary reset of `clinicalSick`, `disease`, `treatments`, `tickMortalityDebt` or `manureKg` was found in the source read.

Evidence class: source-verified; no runtime probe.

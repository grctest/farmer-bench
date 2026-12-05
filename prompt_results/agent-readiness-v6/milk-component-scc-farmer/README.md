# Milk-component and SCC farmer — audit (prompt 71)

**Overall verdict: Partially functional.**
**Technical support: Partial.** Component pricing, SCC gates, and the cold
chain are live end-to-end at source level, and prompt items MC-01/MC-02 are
resolved in current source — but the SCC diagnostic can launder a herd's SCC,
kg-collected lots cannot be sold with `sell_product`, and the graded warm-tank
dump is dead code on the sale path.
**Economic viability: Not established.** No runtime probe was run; premium
pricing is reachable only in a narrow late-lactation/low-SCC window
(stage 7), and several strategies differ by tool choice rather than herd truth.

Persona: milk-quality specialist — lactation curves/dry-off, SCC testing,
cold-chain discipline, component-priced milk sale. Seed/ruleset/horizon for
any probe (`--seed 1`, single `realism_v1` baseline, 365 days) recorded, not
executed. Evidence: **source-verified** unless marked; **runtime-probed**:
none.

## Re-audit guard outcomes (prompt notes re-checked at current owners)
- **MC-01 — RESOLVED, contrary to the prompt's still-open note.** The sale path
  no longer clamps: `bulkTankObservation(welfareHerds)` →
  `headWeightedTankTempC` (deliberately unclamped,
  `engine/dairy-operations.ts:352`) feeding `milkOutletBlock` +
  `milkAndBlock` (`tools/livestock/registry-livestock-sales.ts:828,859,898`);
  collect uses persisted `herd.tankTempC` (`registry-livestock.ts:1611`);
  caller `tankTempC` is ignored and echoed (`ignoredArgs`). `headWeightedTankTempC`
  **has** a live caller (`bulkTankObservation` l.379, used by sale + dairy status).
- **MC-02 — RESOLVED as noted:** collect passes
  `skillFactor: workerSkillFactor(state, boundMilker)` clamped 0.5–1.25 into
  `milkComponentPricing` (`registry-livestock.ts:1678`).

## Index
- `evidence-matrix.md` — all seven stages, one matrix.
- `01-orientation.md` … `07-profit.md` — stage documents.
- `findings-and-fixes.md` — ranked findings (MC-03…), exact fixes, +/− regressions.
- `verification.md` — method and limits.

## Top findings
1. **MC-03 (High)** — SCC diagnostic re-rolls herd SCC from a seeded draw
   (`80 + result*420`) and can overwrite a 390k SCC down to ~90k and clear
   mastitis cases, upgrading saleability without treatment
   (`engine/herd-health-programme.ts:290-314`).
2. **MC-04 (Medium)** — `collect unit=kg` lots are invisible to
   `sell_product product=milk` (unit filter), stranding the prompt's
   collect→sell sequence with a bare `INSUFFICIENT_INVENTORY`.
3. **MC-05 (Medium)** — graded tank-dump share is unreachable at sale:
   `milkAndBlock` binary-blocks >4°C before the dump-share revenue scaling
   (which therefore always sees share 0).
4. **MC-06 (Medium)** — `milkOutletBlock.payableMultiplier` and disposal cost
   are computed then discarded by the sale handler; alternate outlets get
   processor pricing and refusals post no disposal cost.
5. **MC-07 (Medium)** — sale mixes authorities: SCC/components are lot-settled,
   but withdrawal and tank temperature are re-gated on the *current* herd.

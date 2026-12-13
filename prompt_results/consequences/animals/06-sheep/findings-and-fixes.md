# Findings and fixes — sheep

Counts (this run): **Critical 0 · High 0 · Medium 2 · Low 3.**

Evidence classes: source-verified unless stated. No finding is based on a runtime probe.

## Resolved since prior audit

The prior run in this folder reported `S-01`, `S-02`, `S-03` and `NEW-01`. Each is
re-checked against current source:

| Prior id | Disposition | Current evidence |
|---|---|---|
| NEW-01 (High) — one clip becomes two wool lots | **Resolved** | `livestock-husbandry.ts#applyWoolClip` (:2037) is now the single clip authority: it refuses `ALREADY_SHEARED` by year and by deterministic `WOOL-<year>-<herdId>` lot id, and consumes `productUnits` / `productUnitsByProductId.wool` into the lot. Both producers delegate: `animal-enterprises.ts#shearWool` (:268-297) and the `husbandry_task shear` block in `tools/registry/animal-care.ts` (:629-642). `manage_livestock action:collect product:wool` therefore finds no bucket left after a shear. |
| S-01 (Medium) — wool lot lacks storage/provenance metadata | **Still open (partially addressed)** | `applyWoolClip` now stamps `origin: { herdId, day, yearIndex }` (:2107-2111), but no `storageQuality` is written and there is no Night wool-aging pass. See F-02. |
| S-02 (Low) — wool price is a provisional constant | **Still open** | `animal-enterprises.ts#WOOL_CENTS_PER_LB` = `113` remains a literal used for clip book value; the catalog `wool` row (`catalog/data/products/livestock.json`) also carries `113` with `provenance.confidence: low`. See F-04. |
| S-03 (Low) — moisture taint hard-coded off | **Still open** | `animal-enterprises.ts#woolGradeForHerd` (:43-49) still calls `fleeceConditionGrade(herd, ordinal, false)`. See F-03. |

The prior report also said `care.ts` was unreadable; it is readable in this environment and
was audited (no defect found in `careStatus`).

---

## F-01 (Medium) — Copper deaths at the minerals path remove herd head/value without a livestock write-off

- **Severity:** Medium (ledger/asset divergence; cash and NAV are not inflated).
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/livestock-nutrition.ts#applyCopperPoisoning`
  (herd-level branch :792-818, per-head branch :820-885) reduces `herd.head` and
  `herd.valueCents` directly. The caller `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup`
  (:750-833) posts only the veterinary expense. The Night mortality wrapper that posts
  `livestockWriteOffEntries` is `src/farmbench/engine/livestock.ts` (:554-568, :651-661) and
  only sees value changes produced inside the tick.
- **Why it matters:** `livestock` is a real ledger asset account
  (`ledger.ts` chart :70). After a tool-path copper kill the account still carries the dead
  animals' book value while `HerdState.valueCents` has dropped, so the balance sheet and the
  herd state disagree. `state/invariants.ts` only asserts double-entry balance (:1138), so
  the drift is silent.
- **Exact fix:** in `mineralsFollowup` (or inside `applyCopperPoisoning` returning the removed
  value), compute `valueRemovedCents = before.valueCents - after.valueCents` and add
  `livestockWriteOffEntries(valueRemovedCents)` to the same `postLedgerEntry` as the vet cost
  (or a second balanced entry with memo `Copper mortality write-off: <herdId>`). Do not post
  a sale-margin leg; this is a loss, not a sale.
- **Positive regression:** sheep at 40 head, dose 2 kg `mineral-mix`; expect the `livestock`
  ledger balance to fall by exactly the herd `valueCents` drop and the entry to balance.
- **Negative regression:** a dose of `sheep-mineral` posts no copper treatment and no
  write-off; herd value and ledger are unchanged apart from the inventory transfer.

## F-02 (Medium) — Wool lots have no storage quality, no post-shear re-grade and no wool-store incident

- **Severity:** Medium.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/livestock-husbandry.ts#applyWoolClip`
  (:2037-2121) builds the lot with `id/productId/quantity/unit/valueCents/grade/origin`
  only. `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd` (:43-49) grades once
  at shearing. The egg analogue is `species-husbandry.ts#advanceSpeciesChoresNight`
  (:1018-1063), which steps egg grades down on warm/long storage. The herd fire/spill seam
  (`species-husbandry.ts#registerHerdIncident`) covers `sheep` in `HERD_INCIDENT_SPECIES`
  but not the wool inventory lot.
- **Why it matters:** a clip stored damp, muddy or contaminated keeps its shearing-day
  grade and value forever, so post-shear degradation and buyer refusal on storage grounds
  cannot happen. A wool-store fire/spill has no wool consequence at all.
- **Exact fix:** stamp `storageQuality: { storedYearIndex, storedDay, holdingTempC? }` on
  the lot; add a Night pass (alongside the egg cold-chain loop) that steps the wool grade
  down (never up) from persisted moisture/condition and rewrites `valueCents` to
  `quantity × base × gradeMultiplier`; extend the incident seam with a wool-store lot
  write-down or document explicitly that wool storage is not modelled.
- **Positive regression:** shear a `B` clip, store it damp for the documented window →
  grade steps to `C` and the sale multiplier drops.
- **Negative regression:** a dry, promptly sold clip keeps `B` and its original value.

## F-03 (Low) — Moisture taint is hard-coded off in wool grading

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/animal-enterprises.ts#woolGradeForHerd`
  (:43-49), literal `false` third argument to `fleeceConditionGrade`.
- **Why it matters:** the taint branch in `livestock-husbandry.ts#fleeceConditionGrade`
  (:1984-1990) drops A→B and B→C and is live code, but no sheep caller passes `true`, so wet
  fleece damage is priced only indirectly through health.
- **Exact fix:** derive the flag from persisted state (e.g. recent precipitation while the
  fleece was unshorn plus paddock/pen wetness) and pass it to `fleeceConditionGrade`.
- **Positive regression:** a flock carrying the wet-fleece marker grades at most `B`.
- **Negative regression:** a dry flock's grade is unchanged.

## F-04 (Low) — Wool price basis is a provisional constant duplicated by the catalog

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/animal-enterprises.ts#WOOL_CENTS_PER_LB`
  (:31); catalog `wool` row in `src/farmbench/catalog/data/products/livestock.json`
  (`base_price.amount_cents: 113`, `provenance.confidence: low`).
- **Why it matters:** the clip's book value and the sale base price are two copies of an
  uncalibrated number; a catalog change would silently diverge from the book value.
- **Exact fix:** bind the book-value price to the catalog provisional register (as
  `fishProvisionalPrice` does) or read the catalog `wool` base price through one reader, and
  publish `constantId`/limitation on the readout.
- **Positive regression:** a catalog override changes both book value and settled price.
- **Negative regression:** with no override the `113c` fallback is used and disclosed.

## F-05 (Low) — Nightly copper dose uses the whole mineral reserve, not the copper lot quantity

- **Severity:** Low.
- **Evidence class:** source-verified.
- **Exact file/symbol:** `src/farmbench/engine/livestock-nutrition.ts#applyNightlyCopperDose`
  (:913-947), `quantityKg = herd.minerals?.inventoryKg ?? 0` (:936).
- **Why it matters:** severity is `doseMgPerHead / 50`; if a flock holds copper-free
  `sheep-mineral` reserve while its active feed lot is a copper lot, the reserve inflates the
  modelled dose, deaths and withdrawal beyond what was actually consumed.
- **Exact fix:** carry the copper-bearing quantity consumed from the feed lot (or the dose
  stamp's lot quantity) on the dose key/state and use that in `assessCopperPoisoning`,
  keeping `herd.minerals.inventoryKg` for the mineral-balance readout only.
- **Positive regression:** a flock with 10 kg sheep-mineral reserve plus 0.5 kg cattle
  mineral doses computes severity from 0.5 kg.
- **Negative regression:** with no other mineral reserve the current dose is unchanged.

## Enhancement summary

| Id | Disposition | Evidence |
|---|---|---|
| NEW-01 | Resolved | source-verified |
| S-01 | Still open → F-02 | source-verified |
| S-02 | Still open → F-04 | source-verified |
| S-03 | Still open → F-03 | source-verified |
| F-01 | New | source-verified |
| F-05 | New | source-verified |

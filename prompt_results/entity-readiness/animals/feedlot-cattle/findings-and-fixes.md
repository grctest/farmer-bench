# Findings and fixes — feedlot cattle

---

## F1 — MEDIUM — `beef_feedlot` alias is tool-level, not catalog-level
**Finding.** `parseAnimalCatalog:17-46` resolves only exact ids; `canonicalSpeciesId:1373-1376` handles `beef_feedlot`. Prompt says "calibrated alias" — it is a tool alias plus a calibrated species id (`calibrated-livestock.ts:27`), not a catalog alias.
**Fix.** Document the alias location in `lat.md/catalog-loaders.md`, or add catalog alias resolution if agents are expected to pass aliases to catalog APIs.
**Regressions.** +: `buyLivestock species=beef_feedlot` → feedlot herd. −: unknown alias → `UNKNOWN_SPECIES`.

---

## F2 — MEDIUM — No pre-purchase THI/pen-condition disclosure
**Finding.** THI and facility capacity are live, but no dedicated tool-level pre-commit disclosure of pen condition/heat band was found.
**Fix.** Add `facilityId`, `isCfo`, `capacityHead`, `thiBand`, `penCondition` to observation.
**Regressions.** +: agent sees band before placing. −: over-cap placement rejected with cap.

---

## F3 — MEDIUM — No mud/cold-pen penalty symbol
**Finding.** Heat intake is live; no dedicated `penMudPenalty`/cold-pen factor confirmed.
**Fix.** Add the factor to heat load and observation.
**Regressions.** +: moderate conditions full gain. −: mud/cold lowers gain and grade.

---

## F4 — LOW — No dedicated pen-cleaning routine id
**Finding.** Chores are generic; no `pen_cleaning` routine confirmed in `ROUTINE_PROCEDURES`.
**Fix.** Add it and expose due chores.
**Regressions.** +: clean pen no penalty. −: duplicate claim rejected.

---

## F5 — LOW — No seeded prime-vs-standard cash comparison
**Finding.** Grade ladder is live (probe: prime vs standard), but no run-level proof that equal-weight higher grade earns more cash.
**Fix.** Add a two-pen fixed-seed probe.
**Regressions.** +: prime cash > standard cash. −: caller grade label ignored.

---

## F6 — LOW — Phase-gap penalty not seeded-probed
**Finding.** `cattlePhaseGainFactor` is live (probe gap2=0.6) but no fixed-seed run confirms the 0.8/0.6 gain effect on weight.
**Fix.** Add a seeded broken-sequence probe.
**Regressions.** +: matched phase factor 1.0. −: broken sequence lowers weight.

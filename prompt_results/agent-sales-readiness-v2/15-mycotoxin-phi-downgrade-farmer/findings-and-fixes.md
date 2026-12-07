# Findings and fixes - 15 mycotoxin-phi-downgrade

Ranked. Counts: **Critical 0, High 0, Medium 2, Low 2**.

---

## F15-1 - The PHI breach persists no violation and is never read at settlement

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** detection `src/farmbench/engine/crop-completion-harvest.ts:642-666`;
  grade override `:1337`; flag stored only at `:1386`.
- **Why it matters:** The breach is priced as exactly one grade step (`sample`,
  15%). No `recordViolation` is called, no residue test runs on grain, and sale
  settlement reads `lot.grade`, not `harvestReport.phiViolated`. A lot regraded or
  relabelled later carries no residue-specific evidence of the breach, and the
  documented "label violation for the inspection lottery" is not persisted
  anywhere an inspection can read.
- **Exact fix:** At the harvest PHI branch, call `recordViolation(state,
  { kind: 'phi' })` (the same helper residue failures use,
  `registry-livestock-sales.ts:722`) and stamp a lot-level `phiViolated` field that
  `effectiveGradeForLot` reads, so no later grade edit clears it. Optionally route
  grain through a residue draw when PHI was breached.
- **Regression scenarios:**
  - Positive: harvesting 2 days after a 7-day-PHI spray yields a `sample` lot with
    a persisted PHI violation visible to inspection.
  - Negative: harvesting after the interval yields no violation and no grade cap.

## F15-2 - Zoned harvest hardcodes `phiViolated = false`

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/crop-zones.ts:1087-1088`
- **Why it matters:** The comment says harvest is "post-PHI by construction", but
  the value is a literal `false`, not a derived check. Whole-field harvest computes
  PHI from spray history (`crop-completion-harvest.ts:642-666`); the zoned path
  does not, so the same breach is silently unpunished on a zoned field.
- **Exact fix:** Pass the same PHI verdict into the zone harvest (compute once in
  the harvest caller and thread it in), or call the shared PHI helper here instead
  of the literal.
- **Regression scenarios:**
  - Positive: a zoned harvest inside the PHI window produces a `sample` zone lot
    with `phiViolated: true`.
  - Negative: a zoned harvest after the window leaves grade unchanged.

## F15-3 - Mycotoxin readouts use three different input contexts

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** sale `src/farmbench/tools/registry/markets-tool-sell-spot.ts:573-582`
  (profile, no DON); observation `src/farmbench/engine/observe-views.ts:809-814`
  (DON, no profile); storage risk `src/farmbench/engine/drying.ts:1369` (neither).
- **Why it matters:** The same lot can show different risk indexes and a different
  `sampleGradeSuspected` in different tools, so the agent cannot trust the
  pre-sale readout to match the sale gate. DON still reaches refusal through
  `settledLotPriceCents` (`market-sale-paths.ts:535-548`), which limits the damage.
- **Exact fix:** Have all three call one context builder that always supplies the
  catalog profile and `donRiskPct`.
- **Regression scenarios:**
  - Positive: for a high-DON, wet-held lot, observation, storage risk and sale
    report the same index.
  - Negative: a clean dry lot stays at index 0 in all three.

## F15-4 - Stale reference: `phiViolated` is not in `crop-completion.ts`

- **Severity:** Low
- **Evidence class:** source-verified
- **Exact location:** actual `src/farmbench/engine/crop-completion-harvest.ts:645`;
  `crop-completion.ts` contains no `phiViolated`.
- **Why it matters:** Misdirects review of a compliance-critical path.
- **Exact fix:** Update the prompt/lat citation to
  `crop-completion-harvest.ts#phiViolated`.
- **Regression scenarios:**
  - Positive: grep resolves the PHI logic to `crop-completion-harvest.ts`.
  - Negative: no duplicate PHI implementation exists in `crop-completion.ts`.

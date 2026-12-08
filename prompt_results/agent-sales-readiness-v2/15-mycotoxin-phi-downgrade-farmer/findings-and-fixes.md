# Findings and fixes - 15 mycotoxin-phi-downgrade

Ranked. Counts: **Critical 0, High 0, Medium 2, Low 2**.

---

## [INVALIDATED] F15-1 - The PHI breach persists no violation and is never read at settlement

- **Severity:** Medium -> **Invalidated** (the central claims are false)
- **Evidence class:** source-verified
- **Exact location:** detection `src/farmbench/engine/crop-completion-harvest.ts:642-666`;
  grade override `:1337`; flag stored only at `:1386`.
- **Invalidation reason:** `recordViolation` **is** called on a PHI breach:
  `crop-completion-harvest.ts:1611` branches on `phiViolated` and
  `:1632-1636` calls `recordViolation(state, { kind: 'spray_label', fieldId })`.
  The violation is persisted in `extendedSystems.compliance.violations` and the
  inspection lottery prices `spray_label` (`compliance.ts:788-841`,
  `INSPECTION_FINE_CENTS.spray_label = 5000`). The lot flag is persisted in
  `harvestReport.phiViolated` (`:1386`) and surfaced to the agent via
  `readGrainLotQuality` (`harvest.ts:1010`) and observation
  (`observe-views.ts:847`). The suggested fix is also a wrong target: `'phi'`
  is not a `ViolationKind` (`compliance.ts:788-813`), and the correct
  `spray_label` kind is already recorded.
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

## F15-2 (Medium -> Low) - Zoned harvest hardcodes `phiViolated = false`

- **Severity:** Medium -> **Low** (the zoned path blocks the harvest instead of pricing a breach)
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/engine/crop-zones.ts:1087-1088`
- **Re-verified:** `src/farmbench/engine/crop-zones.ts:1028-1032` throws
  `ZONE_PHI_BLOCKED` when `isZonePhiBlocked` (`:730-745`) is true, so a zoned
  harvest cannot occur inside a recorded zone PHI; the literal `false` at
  `:1087` is post-PHI by construction, not an unpunished breach
  (source-verified). Zone PHI is written when a zoned spray completes
  (`crop-zone-commit.ts:752-777`). Residual (not established): whether a
  field-level spray on a zoned field mirrors its PHI into `zone.pesticidePhiUntilDay`;
  if it does not, a zoned harvest could miss a field-level interval. That would
  be the real defect, not the literal.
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
- **Re-verified:** `markets-tool-sell-spot.ts:573-582` (profile passed, no
  `donRiskPct`; bin temperature from `lotBinTemperatureC`); `observe-views.ts:809-814`
  (`donRiskPct` passed, hard-coded 20 C, no profile); `drying.ts:1369`
  (`mycotoxinRiskIndex(moisturePct, grainTemperatureC, hours)` with neither
  profile nor DON; default temperature 25 C) (source-verified).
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
- **Re-verified:** `src/farmbench/engine/crop-completion-harvest.ts:645`;
  grep `phiViolated` finds no match in `crop-completion.ts` (source-verified).
- **Why it matters:** Misdirects review of a compliance-critical path.
- **Exact fix:** Update the prompt/lat citation to
  `crop-completion-harvest.ts#phiViolated`.
- **Regression scenarios:**
  - Positive: grep resolves the PHI logic to `crop-completion-harvest.ts`.
  - Negative: no duplicate PHI implementation exists in `crop-completion.ts`.

## New findings (enhancement pass)

## NEW-01 - A residue-test fine is skipped entirely when cash is below the fine, with no payable recorded

- **Severity:** Medium
- **Evidence class:** source-verified
- **Exact location:** `src/farmbench/tools/livestock/registry-livestock-sales.ts:727-746`
  (`fined = ... rejected.finance.cashCents >= fineCents ? postLedgerEntry(...) : null`),
  `:747-757` (`finedState` falls back to `rejected`), `:767-774`
  (`residueFinePosted` is only set when `fined !== null`).
- **Why it matters:** A failed residue test rejects the sale and records the
  violation, but the published 30,000-cent fine (`food-safety.ts:178`) is charged
  only if the farm happens to hold enough cash. With low cash nothing is posted
  and no receivable/payable is created; the debt survives only as a possible
  future retry of the same sale. The result data even reports `fineCents` while
  `finePosted: false` (`:788-789`), so the agent cannot tell a paid fine from a
  waived one. This is the same cash-capped-fine pattern the synthesis flags for
  other modules (synth 03, item 2), here in the residue path.
- **Exact fix:** Charge `min(cash, fineCents)` and post the remainder to
  `accounts_payable` (a shared `payOrAccrue` helper), or refuse the sale until
  the fine is paid while recording the payable immediately. Always claim the
  `fineKey` once the liability is recorded.
- **Regression scenarios:**
  - Positive: zero cash + a failing residue test leaves cash at 0 and a
    30,000-cent payable (violation + `residueFinePosted` set); with enough cash
    the payable is 0 and cash falls by exactly 30,000.
  - Negative: a passing residue test posts no fine and no payable, and replaying
    the same failing sale does not double-post.

## Enhancement pass summary

| Finding | Disposition |
|---|---|
| F15-1 | **Invalidated**: `recordViolation({kind:'spray_label'})` is called at `crop-completion-harvest.ts:1632-1636`; `phiViolated` is persisted and observable. Fix target `'phi'` does not exist. |
| F15-2 | Corrected: Medium -> Low. Zoned harvest throws `ZONE_PHI_BLOCKED` (`crop-zones.ts:1028-1032`); the literal is post-PHI by construction. Residual field-spray-to-zone PHI mirroring not established. |
| F15-3 | Confirmed: the three readouts use different contexts (profile/temperature/DON). |
| F15-4 | Confirmed: PHI logic is in `crop-completion-harvest.ts`, not `crop-completion.ts`. |
| NEW-01 | New: Medium - residue fine silently skipped when cash is short, no payable. |

Counts: **confirmed 2, corrected 1, invalidated 1, new 1**.
Runtime status: the seeded-year PHI-breach cost remains **needs-runtime**
(not re-probed; no dispatcher probe authorized).

# Findings and fixes — safe-integer quantities

Ranked Critical / High / Medium / Low. Evidence classes: source-verified,
committed-artifact, runtime-probed, historical. No runtime probe was run.

Counts: Critical 0, High 0, Medium 1, Low 1.

---

## F-SI-01 (Medium, corrected: live caller confirmed) — Unit converters return unrounded floats; rounding is opt-in

- **Severity:** Medium
- **Evidence class:** source-verified (+ historical fractional-kg reports in the
  prompt, not re-probed)
- **File/symbol:** `src/farmbench/core/units.ts#convertByFactor` (`212-218`),
  `#toScaledInteger` (`184-196`), mass converters (`92-130`);
  `src/farmbench/core/money.ts#assertSafeInteger` (`22-27`).
- **Live-caller chain:** converter → handler → inventory/soil write; only
  `toScaledInteger` calls `assertSafeInteger` on the converted value. The hub
  (`invariants.ts:1445-1448,1522-1537`) rejects a fractional inventory quantity
  at the end of the tool call.
- **Why:** `1 cwt = 45.359237 kg`, `1 tonne = 1000 kg` (exact) and
  `1 short ton = 907.18474 kg` are non-integers in kilograms. Any path that
  stores the raw converter output persists a fraction. The hub then aborts the
  entire commit with an opaque `state contains a negative or unsafe quantity`
  error instead of rounding, so a legitimate t/cwt lot can be un-storable.
- **Corrected (live caller found):** the path is not latent. The post-harvest
  processing line converts the lot with `lotQuantityKg`
  (`src/farmbench/engine/postharvest.ts:486`), converts consumed and kept mass
  back with `kgToLotUnit` (`503-518`, `539-542`), and stores `keptUnits` as the
  graded lot's `quantity` (`581`). `kgToLotUnit` floors bushels (`274`) and
  flower bunches (`279`) but returns raw floats for `cwt`/`short_ton`/`tonne`
  (`263-269`), so a cwt lot with trim loss yields a fractional graded quantity
  that `assertNonNegative` rejects at the end of the tool call
  (`invariants.ts:1445-1448,1522-1525`). Severity stays Medium: the tool call
  fails closed, but a legitimate cwt/t lot cannot be processed.
- **Exact fix:** make every converter that feeds state return
  `toScaledInteger(value * factor, scale)` with an explicit scale (for example
  grams or milli-units), or add `roundToInteger` at the inventory write seam and
  keep the raw converters for display only. Also call
  `assertNonNegativeInteger` on the rounded quantity before storing.
- **Positive regression:** convert 1 cwt to kg and store via the fixed path →
  a whole-kilogram quantity (e.g. 45 at scale 1 or 45359 at scale 1000), no hub
  error. Negative: store raw `45.359237` → hub throws on the next commit.
- **Improved fix:** in addition to the write-seam rounding, make `kgToLotUnit`
  round consistently for every mass unit (it already floors bushels and flower
  bunches), and add a post-harvest regression that runs a cwt lot through a line
  with non-zero trim loss. Keep the raw converters exported for display so
  `public/core.ts` consumers do not regress.

---

## F-SI-02 — Hub's non-negative sweep is a hand-maintained field list

- **Severity:** Low
- **Evidence class:** source-verified
- **File/symbol:** `src/farmbench/engine/state/invariants.ts#assertNonNegative`
  (`1411-1538`).
- **Live-caller chain:** `assertStateInvariants` → `assertNonNegative`.
- **Why:** the sweep enumerates named fields. A new extended money or quantity
  field is only checked if someone adds it here (or a per-domain validator).
  The list also deliberately exempts work-order and field acres from the integer
  rule (`fractionalLabels`, `1506-1520,1522-1526`) without a named rationale in
  the error.
- **Exact fix:** derive the sweep from a registry of money/quantity accessors
  (or a typed helper that every new field must register), and add a test that
  every numeric money field in `FarmState` is enumerated. Document the acres
  exemption in `lat.md/core-primitives.md#Money and rounding`.
- **Positive regression:** add a fractional value to an already-enumerated field
  → hub throws with the field label. Negative: add a new unregistered field →
  a coverage test fails instead of the gap shipping silently.
- **Re-verified:** `assertNonNegative` is still a hand-written list
  (`invariants.ts:1411-1534`, source-verified); the acres exemption is still the
  `fractionalLabels` set (`1506-1520,1522-1526`), and inventory quantity is still
  required to be a safe integer (`1445-1448`).

---

## Enhancement pass summary

| ID | Disposition |
| --- | --- |
| F-SI-01 | Corrected: live caller confirmed (`postharvest.ts:486,503-518,539-542,581`); severity unchanged (Medium); fix improved |
| F-SI-02 | Confirmed (`invariants.ts:1411-1534`) |

Counts: confirmed 1, corrected 1, invalidated 0, superseded 0, needs-runtime 0,
new 0. Fixed setup: seed 42, current ruleset, "standard diversified farm",
365 days; runtime not re-probed.

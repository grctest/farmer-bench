# Findings and fixes — strawberry planting block

Counts: **Critical 0 · High 0 · Medium 4 · Low 3**. Runtime not re-probed; all findings source-derived.

---

## ST-01 (Medium) · Provisional yield/price remains unverified
- **Evidence:** source-verified (register) + committed-artifact (provisional estimate text).
- **Where:** `perennial-blocks.ts:178-203,937-963`; `catalog/data/.../source-register.ts:1423-1439`
  (`tolerancePct: 50`, confidence low); `catalog/provisional.ts:891-899`.
- **Why it matters:** the only in-horizon perennial's whole economics rest on a plan estimate with
  no sourced variety trial. The lot is marked and haircut 50%, and no path promotes it to calibrated
  economics — so the tag is honest, but the enterprise is unverified.
- **Fix:** register a sourced variety trial (or several) and replace the provisional constant; until
  then keep the haircut and the marker on every readout.
- **Positive regression:** with a sourced trial, `provisional` disappears from the lot and the haircut is
  the sourced tolerance.
- **Negative regression:** with the provisional constant, the lot always carries
  `provisionalConstantId` and a haircut in `(0,99]`.

---

## ST-D (Medium) · Pre-commitment disclosure doubles strawberry value
- **Evidence:** source-verified.
- **Where:** `registry/perennial-blocks.ts:492-494` (`realizableValueCentsPerAcre = yieldLb × price`)
  versus `perennial-blocks.ts:941-946` (harvest value is haircut by 50%).
- **Why it matters:** an agent deciding whether to establish strawberry sees ≈1.54M¢/acre while the lot
  can settle at ≈0.77M¢/acre. That is a material overstatement of the only in-year perennial, repeated
  by `get_perennial_status` (`registry/perennial-blocks.ts:548-570`) and the payback alert
  (`observe-alerts.ts:1023-1026`).
- **Fix:** compute the disclosed realizable value from the same haircut applied at harvest (or show
  both haircut and un-haircut explicitly with the provisional marker).
- **Positive regression:** for strawberry, disclosed realizable equals the harvest lot value at the
  median factor.
- **Negative regression:** for a non-provisional crop (apple), disclosed realizable is unchanged.

---

## ST-A (Medium) · Profile `chillHours` is dead data
- **Evidence:** source-verified.
- **Where:** `perennial-blocks.ts:157` (strawberry 400). No reader in `src/farmbench`; chill is only
  consumed for annual stands (`agronomy.ts:1096-1166`, `phenology.ts:134,595`).
- **Why it matters:** a published 400-hour chill requirement never gates bearing, bloom or frost risk.
- **Fix:** consume it in the block phenology/bearing path, or remove it from every profile.
- **Positive regression:** a low-chill year changes the strawberry factor or bearing date.
- **Negative regression:** other profiles' numbers are unchanged.

---

## ST-06 (Medium, tracked caveat) · Generic structure wear versus full-cost basis
- **Evidence:** source-verified.
- **Where:** `finance/structure-wear-night.ts:15-32`; `machinery.ts:521-533`;
  `scoring.ts:276-283,286-298,368-372,584-590,700-722`; `perennial-blocks.ts:388-400,1207-1213,1236-1248`.
- **Why it matters:** the block loses ≈6%/year to generic wear with no orchard lifecycle, while the
  ledger keeps full cost; salvage is worn resale and NAV equals it only through a second bucket.
- **Fix / regressions:** as cherry CH-06 (exempt or age-curve the `PERENNIAL-*` structure; stamp the
  full basis at establishment; reconcile `equipment` to salvage).

---

## ST-B (Low) · Prune once/year guard not season-aligned
- **Evidence:** source-verified.
- **Where:** `perennial-blocks.ts:443-448` (window 340–60 wraps the year).
- **Fix:** key on the dormant-season id, not `clock.yearIndex`.
- **Positive regression:** second prune in one dormant season is rejected.
- **Negative regression:** one prune per season still succeeds and clears injury.

---

## ST-C (Low) · `nextTool` can name harvest before the bearing anniversary
- **Evidence:** source-verified.
- **Where:** `perennial-blocks.ts:1360-1365`; `observe-alerts.ts:3033-3048`.
- **Why it matters:** on the establishment day the observation points at a harvest that returns
  `NOT_BEARING` (`:865-870`).
- **Fix:** include the same-year `establishedDay`/bearing check when choosing `nextTool`.
- **Positive regression:** establishment-day block reports a wait tool, not harvest.
- **Negative regression:** a bearing block still reports harvest.

---

## ST-E (Low) · Skipped marker can suppress the real yield record
- **Evidence:** source-verified (latent).
- **Where:** `perennial-blocks.ts:575-583` versus `:911`.
- **Why it matters:** if a current-year skip marker exists, harvest mints the lot but the yield record
  no-ops. No public tool writes a current-year skip, hence Low.
- **Fix:** verify/force the record write in `harvestBlock` before minting.
- **Positive regression:** a skipped year is replaced by the real score on harvest.
- **Negative regression:** advisory records still do not consume the year's real slot.

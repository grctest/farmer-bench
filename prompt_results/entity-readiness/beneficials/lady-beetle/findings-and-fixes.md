# Findings and fixes - lady beetle

## BEN-L1 - Per-acre release band charged against a per-each input lot price (Low)

- Evidence: `releaseBeneficials` charges `costCentsPerAcre * acres` while the `beneficial:lady_beetle` product lot is priced per each; the two bases are not reconciled (source-verified caveat from the prompt note, unit mismatch visible in the handler's cost vs lot decrement).
- Fix: `src/farmbench/engine/beneficials.ts#releaseBeneficials` - either convert the lot decrement to acres-equivalent units or price the lot per acre, and publish one basis.
- Regression: positive - the cash charge equals the lot value consumed for the same release; negative - a release without a lot charges cash only.

## BEN-L2 - No careful-vs-control pest/yield proof (High for evidence)

- Evidence: the suppression path reaches `fieldPestQuality` (source-verified), but no paired run shows a harvested quality improvement.
- Fix: add a unit test that builds two identical soybean stands, releases on one, advances the same weather, and asserts the treated stand's pest quality is higher and the untreated control is unchanged.
- Regression: positive - treated > control; negative - a non-target crop release is refused.

## BEN-L3 - Year-boundary window clamp (Low)

- Evidence: `isActiveBeneficialRelease` requires the same `yearIndex`, so a release made in December expires at the year boundary rather than after its full 30 days (source-verified logic).
- Fix: use the absolute-day coordinate (`absoluteRunDay`) for the persistence window.
- Regression: positive - a day-350 release survives 30 days into the next year; negative - an earlier-year record is still winter-killed.

## BEN-L4 - First-target-only suppression in the release view (Low, applies to multi-target profiles)

- Evidence: the release view reports one target; `lacewing` targets two pests (see `beneficials/lacewing`).
- Fix: `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` - report every target and the per-guild suppression.

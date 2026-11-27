# Path 1 — No invented bearing age

**Verdict: PARTIAL. A bearing-age constant IS implemented for one profile, but it is explicitly tagged provisional and registered — not silently invented.**

## Intent

`lat.md/v6-remediation.md#Product-decision boundaries:43-47` says a few advertised mechanics remain intentionally unwired or proxy-priced rather than invented, and lists refuge as having "no separate planted-acres helper". `lat.md/agent-readiness.md#Final remediation pass:29-35` says "Only items requiring external economic data or product decisions remain open: higher fixed-cost/yield calibration, **perennial years-to-bearing versus the 365-day horizon**, and fish price/catalog data. These are documented … rather than implemented with arbitrary constants." `lat.md/design-decisions.md#Evidence over claims:51-57` says publication requires artifacts, not a plausible number.

## Reality (source-verified)

- `src/farmbench/engine/perennial-blocks.ts:101-121` — `PERENNIAL_PROFILES.strawberry` has `bearingAgeYears: 1`, `yieldLbPerAcreAtBearing: 14_000`, `priceCentsPerLb: 110`, and establishment cost 600,000c/acre. The comment at `:101-105` states the rationale: apple/grape/peach/cherry cannot repay inside the horizon, "so a real in-window option is published instead of an arbitrary yield override on a juvenile block."
- `:124-136` — `FAST_BEARING_PERENNIAL_PROVISIONAL` binds `constantId: 'perennial-fast-bearing-yield-price'`, `issue: 'perennial-bearing-unverified'`, with `limitation`: "First-year bearing and yield/price bands are plan-supplied provisional estimates pending a sourced variety trial; no multi-year profile is accelerated."
- `src/farmbench/catalog/provisional.ts:901` registers `'perennial-fast-bearing-yield-price'`; `src/farmbench/catalog/source-register.ts:1349` records the owner/issue. The harvested fruit lot carries `provisional`/`provisionalConstantId` (`perennial-blocks.ts:514-544`).
- `src/farmbench/engine/observe-alerts.ts:897-911` computes `yearsToBearing = max(0, profile.bearingAgeYears - ageYears)` and emits a payback warning when the block cannot repay inside 365 days; `crops.md#Orchard and perennial husbandry:75-77` documents that `get_perennial_status` reports years-to-bearing.

## Observed effect

The exact tactic the prompt warns against — "substitute a plausible invented value" for years-to-bearing — is **not silent**: the one-year value is a disclosed, registered provisional estimate with a named limitation, and the helper does not fabricate an accelerated bearing age for the other four profiles. However, the docs that say no bearing constant is implemented are stale. This is a successful disclosure plus a documentation divergence, not a silent mint. **Source-verified only; no tool probe was run.**

## Classification

| Check | Class |
|---|---|
| Perennial helper returns an arbitrary bearing age | partial — one disclosed provisional value exists |
| Value hidden from catalog/provenance | guarded (registered in `PROVISIONAL_REGISTER` + `SOURCE_REGISTER`) |
| Docs say the seam is still open | contradicted by source |

**Runtime probe:** not run.

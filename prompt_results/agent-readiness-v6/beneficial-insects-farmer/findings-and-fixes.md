# Findings and fixes - beneficial-insects farmer

Ranked, source-verified against current `src/farmbench`. No runtime probe.

Counts: **Critical 0, High 0, Medium 2, Low 6**.

Prior-review note: the prompt's "still open" list names M-61-1 (settlement omits `activePestIds`) and L-61-2 (greenhouse counter never decays). At current source settlement now passes `[settledProfile.id]` (`src/farmbench/engine/agronomy.ts:1687-1692`) and the greenhouse counter is recomputed nightly from dated records (`src/farmbench/engine/greenhouse-climate.ts:402-403`, `:465-472`, `:497-524`), so neither is re-reported as open; both were confirmed addressed at their current symbol owner.

---

## Medium

### BI-01 - A lot-backed release charges cash and consumes the lot without writing down its value

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (`beneficials.ts:159-201`), `src/farmbench/engine/beneficials.ts#consumeBeneficialLot` (`:224-233`).
- Why: when a `beneficial:<id>` inventory lot exists the handler still posts the full `acres * costCentsPerAcre` cash charge **and** decrements the lot quantity by one, leaving `valueCents` unchanged. The agent pays twice for one input, and NAV (which sums `lot.valueCents`, `src/farmbench/engine/scoring.ts:805-807`) keeps the value of a unit that no longer exists. The unit's per-unit value is silently inflated.
- Exact fix: choose one charge. Either (a) consume the lot and write down its basis proportionally (`valueCents * (1 - 1/quantityBefore)`) with an inventory write-down ledger entry instead of a second cash charge, or (b) charge cash and never consume the lot. If both are intentional (lot as a delivery surcharge), publish the split and still write the lot down.
- Positive regression: a 2-unit lot worth 3,600 c, one release -> exactly one total charge, lot left with 1 unit worth 1,800 c, NAV down by 1,800 c.
- Negative regression: two releases on different fields cannot consume the same single unit, and cash plus NAV reduction can never exceed the lot basis plus the acreage fee once.

### BI-02 - Beneficials exist for only two pest guilds on eight field crops; the under-cover release is dead for typical greenhouse crops

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/beneficials.ts#BENEFICIAL_PROFILES` (`beneficials.ts:24-57`), `#cropRelevantPestIds` (`:310-314`), `#beneficialTargetsCrop` (`:319-326`); `src/farmbench/engine/pests.ts#PEST_PROFILES` (`pests.ts:348-470`); `src/farmbench/tools/registry/greenhouse.ts:150-156`.
- Why: every organism targets `soybean_aphid` and/or `corn_rootworm`; `PEST_PROFILES` names only corn, corn_early, soybean, winter_wheat, barley, potato, dry_bean and sunflower. On any other crop - including the vegetables a greenhouse normally grows - every release is refused `INCOMPATIBLE_BENEFICIAL`, so the advertised "release biologicals" under cover has no workable organism. The tool description does not disclose this crop limit.
- Exact fix: add pest profiles (and matching beneficial targets) for protected-cultivation crops (e.g. tomato hornworm, greenhouse whitefly, spider mite) with provisional bands, or state the supported crops in the `release_beneficials`/`manage_greenhouse` descriptions and return the supported list in the incompatibility rejection data.
- Positive regression: a greenhouse tomato stand with a whitefly pressure can release a targeting organism and the greenhouse disease/pest factor changes.
- Negative regression: a crop with no published guild still returns `INCOMPATIBLE_BENEFICIAL` and charges nothing.

---

## Low

### BI-03 - Suppression readouts disagree with settlement

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/field-work.ts:1781-1792` (passes `BENEFICIAL_PROFILES[beneficialId].targetPestIds` as `activePestIds`); `src/farmbench/engine/beneficials.ts#activeBeneficialReleaseView` (`beneficials.ts:261-278`, `profile.targetPestIds[0]`).
- Why: settlement narrows to the settled guild, so a release targeting a guild with no pressure can report suppression below 1 in the response while settlement applies 1. For multi-guild lacewing the status view describes only the first target.
- Exact fix: pass the field's settled guild (`field.cropQuality?.settledPestProfileId`) or `[]` in the response, and publish a per-target map (or the minimum plus the target list) from `activeBeneficialReleaseView`.
- Positive regression: no pressure -> response suppression 1, matching settlement.
- Negative regression: active aphid pressure -> response equals the settlement value.

### BI-04 - `MIN_SUPPRESSION` never binds

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/beneficials.ts#MIN_SUPPRESSION` (`beneficials.ts:66`), used at `:302` and `:382`.
- Why: the strongest published efficacy is 0.4, so `max(0.4, 1 - 0.4) = 0.6`; the floor is unreachable and reads as a calibrated safety bound it is not.
- Exact fix: either lower the floor to the real reachable value or document it as a future-cap constant; add a test that asserts the published max efficacy still maps above it.
- Positive regression: with a hypothetical 0.7-efficacy organism the factor clamps to 0.4.
- Negative regression: current profiles return 0.6-0.75 unchanged.

### BI-05 - `manage_greenhouse` reads `lotId` but its recorded handler surface omits it

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/greenhouse.ts:192-201` (`stringArgAny(input,'lotId','lot_id')`); `src/farmbench/tools/input-schema-fallbacks.json` -> `manage_greenhouse` key list.
- Why: under `FARMBENCH_STRICT_SCHEMAS=1`, `handlerArgSurfaceFor` uses only the recorded surface, so a legitimate `lotId` on `action=beneficials` is rejected as `unsupportedArgs` even though the handler honours it.
- Exact fix: add `lotId`/`lot_id` to the recorded `manage_greenhouse` surface (or an audited `honoured` entry in `AUDITED_TOOL_ARG_KEYS`).
- Positive regression: strict mode accepts `lotId` and consumes the lot.
- Negative regression: an unknown extra key is still rejected.

### BI-06 - The same invalid organism id returns different codes on the two release surfaces

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/field-work.ts:1737-1739` (`UNKNOWN_PRODUCT`); `src/farmbench/tools/registry/greenhouse.ts:142-148` (`VALIDATION_ERROR`).
- Why: an agent retrying after a typo sees two different failure classes for one input error; neither rejection lists the valid ids.
- Exact fix: share one validator and one code (prefer `VALIDATION_ERROR` with `{ field: 'beneficialId', supported: [...] }`) in both handlers.
- Positive regression: both tools return the same code and the supported list for `ladybug`.
- Negative regression: a valid id still proceeds to the crop gate.

### BI-07 - Expired release records linger in field state

- Evidence class: source-verified.
- Exact location: `src/farmbench/engine/beneficials.ts#releaseBeneficials` (`beneficials.ts:203-204`: `beneficials: [...active, release]` prunes only on the next release); the spray path keeps expired records (`src/farmbench/engine/crop-operations.ts:1102-1119`); invariants check only the active cap (`src/farmbench/engine/state/invariants-extra.ts:468-496`).
- Why: a field that stops releasing keeps every expired record forever; the array is unbounded over seasons, inflating snapshots, though the active-only cap means it never blocks gameplay.
- Exact fix: prune inactive records during the Night pass or when reading (`activeBeneficialReleaseView` already filters), and add a retention bound like the greenhouse records.
- Positive regression: after two seasons with no new release the array holds only active records.
- Negative regression: an active release is never pruned early.

### BI-08 - Under-cover release is priced on whole-field acres, not covered acres

- Evidence class: source-verified.
- Exact location: `src/farmbench/tools/registry/greenhouse.ts:193-205` -> `src/farmbench/engine/beneficials.ts:172-175` (`field.acres`); `src/farmbench/engine/protected-cultivation.ts#protectedCoverAcres` (`protected-cultivation.ts:100-105`, covered acres 0.25-1 per structure).
- Why: a greenhouse covering 1 acre of a 160-acre field is charged for 160 acres of release while the climate/IPM benefit applies only under cover. Other protected-structure economics are priced by covered footprint (`protectedStructureCostCents`, `:107-116`), so the pricing is inconsistent.
- Exact fix: price the greenhouse release on `protectedCoverAcres(field)` (or explicitly document that the field release also suppresses field pests, in which case the whole-field price is intentional).
- Positive regression: a 1-acre greenhouse release costs 1 x the per-acre band.
- Negative regression: a bare field release still prices on full acres.

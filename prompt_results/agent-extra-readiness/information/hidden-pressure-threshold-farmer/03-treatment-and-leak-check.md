# Stages 5-6 — Treatment and leak check

## Stage 5: do `spray_field` and `install_wildlife_control` mutate state and charge the ledger?

- **`install_wildlifeControl`: yes.** It refuses unknown field/control, duplicates and cap
  overflow, charges `acres × costCentsPerAcre` from `crop_protection` to `cash` via
  `postLedgerEntry`, appends a bounded `WildlifeControlRecord`, and returns the economic
  decision data (`engine/wildlife.ts#installWildlifeControl`). The tool wrapper enforces
  payback by default (`tools/registry/wildlife.ts:130-175`).
- **`spray_field`: yes, but for crop pests/weeds, not vertebrates.** It books a spray work
  order through the field-work registry and its pest/weed math uses the agronomy profiles
  (`lat.md/precision-agronomy.md#Pest pressure`), never `wildlifePressure`. The prompt pairs
  it with wildlife, but no source connects vertebrate pressure to a spray ticket (W4).

## Stage 6: does any tool, alert or notice expose the raw hidden draw?

**Not verbatim; yes by inversion.**

- The raw per-species draw is never serialized into a tool payload. No `wildlifePressure`
  result object is returned by a tool (source scan of `tools/registry/wildlife.ts`).
- `get_wildlife_status` returns `fieldDamageFactor: wildlifeFieldFactor(field, clock, seed)`
  (`tools/registry/wildlife.ts:200`), which is a deterministic function of hidden pressure.
- The same tool, when `field.wildlife` exists and the latest sighting is stale/absent, sets
  `decisionValues = wildlifePressure(seed, clock, field)` (`wildlife.ts:186-192`) and uses it
  to compute per-control `treat`, `economicThreshold`, `netBenefitCentsPerAcre`,
  `preventableLossCents` and `netBenefitCents` (`wildlife.ts:214-240`). Those are linear in
  hidden pressure and can be inverted with the published control catalogue
  (`wildlifeControlCatalogue`, exposed in the observation at `engine/observe.ts:593-606`).
- `installWildlifeControl` uses `freshWildlifeObservation(...) ?? wildlifePressure(...)`
  when the seam exists (`engine/wildlife.ts#installWildlifeControl`), and returns
  `economicPayback` and net-benefit figures from that decision (`data`, same function), so a
  refused or accepted purchase reveals hidden pressure too.
- Alerts use only fresh noisy observations (`wildlifeAlerts`, `engine/wildlife.ts`), so
  alerts are clean.

This is the central privacy defect: the hidden truth is "private" only in spelling.

**Runtime not re-probed.**

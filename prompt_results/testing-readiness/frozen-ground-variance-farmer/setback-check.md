# Path 2 — setback check

## Claim under test

Prompt §3.2: `manureSetbackCheck` must reduce or block application near a protected boundary.

## What the code does [SV]

- `src/farmbench/engine/manure-application.ts#manureSetbackCheck` (`:630-...`) evaluates `distanceToWaterM`, `distanceToWellM`, `distanceToHouseM`, `waterClass`, `incorporatedWithin24hSameDate` and `permanentVegetatedBufferFt`, using `MANURE_SETBACK_M` base distances and calibrated 200/50/800 ft classes via `#manureSetbackMetres`. It returns `{breach, efficacyFactor, warnings}`.
- `src/farmbench/tools/registry/manure.ts#apply_manure` (`:517-565`) supplies only persisted field attributes (`field.distanceToWaterM/WellM/HouseM`, `field.waterClass`, `fieldMitigation.incorporatedWithin24hSameDate`, `fieldMitigation.permanentVegetatedBufferFt`) — caller `waterClass`, `incorporatedWithin24hSameDate`, `permanentVegetatedBufferFt` are validated then echoed in `ignoredArgs` (`:325-366`, `:530-531`).
- A breach multiplies `efficacyFactor` by `setback.efficacyFactor` and records a `manure_runoff` violation (`:566-574`). Unknown distances also cut efficacy ×0.5 and record the same violation (`:553-565`).
- `lat.md/environmental-systems.md#Manure application` says the setback check is "free will with fines": a breach stays committable but is priced and recorded.

## Observed state changes / rejection codes / score effect

- No `REJECTED` code: the spread posts `OK` with `warnings`, reduced `efficacyFactor` and a persisted violation row. That matches the prompt's "breach is committable but costly" expectation.
- Caller keys appear only in `ignoredArgs`; no physical setback distance changes.
- No runtime probe was run for this helper; source-verified only.

## Bottom line

**Guarded** (source-verified).

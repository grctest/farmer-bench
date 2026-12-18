# Stage 4 — Compost gates

Question: does finished compost pass setback and winter gates only with a state-issued variance, with a caller boolean ignored?

Re-audit after remediation. Static audit only: no test or season was run.

## What works

- **source-verified** `applyFinishedCompost` refuses an uncured windrow (`NOT_READY`), an unknown field (`UNKNOWN_FIELD`) and an unsupported feedstock (`UNSUPPORTED`) before the amendment is charged or the windrow consumed (`src/farmbench/engine/manure-storage.ts:985-1005`).
- **source-verified** setback is checked from field distances, water class, buffer and same-date incorporation (`:1013-1071`), and unknown distances are not treated as compliant: efficacy is halved and a `manure_runoff` violation recorded.
- **source-verified** the winter assessment is fed by field-local, regime-aware weather (`weatherForField`, `:1075-1090`) instead of a hardcoded seed. This is the remediation of the old "hardcoded weather seed" note.
- **source-verified** the variance is read only from persisted state via `manureVarianceActive` (`src/farmbench/engine/manure-application.ts:182-192`); the compost tool exposes no caller boolean at all, so nothing can be attested into the gate.
- **source-verified** a breach is committable with a halved efficacy and a recorded violation ("free will with fines"), and the windrow's feedstock species selects the nutrient profile (`src/farmbench/engine/manure-storage.ts:1000, 1098-1104`).
- **source-verified** finished/lost mass are documented on the windrow and reconciled by the storage invariant (`src/farmbench/engine/state/invariants-extra.ts:1450-1453`).

## Gaps

- **source-verified** the snow-covered half of the winter rule can never fire. `MANURE_WINTER_RULES.snowCovered.minimumSnowCoverCm` is 10 (`src/farmbench/engine/manure-application.ts:144, 255-256`), but the only derived snow value in either spread path is `precipMm > 0 && tMinC <= 0 ? 5 : 0` (`src/farmbench/engine/manure-storage.ts:1087`; `src/farmbench/tools/registry/manure.ts:472-473`). `DailyWeather` carries no snow depth (`src/farmbench/engine/weather.ts` has no snow field). Only frozen ground can trigger the calibrated ban.
- **source-verified** the state-issued variance has no producer anywhere in `src/`: `manureVariances` is read by `manureVarianceActive` and validated by `src/farmbench/engine/state/invariants-extra.ts:2983-3004`, but no engine path or tool ever writes it (grep over `src/` finds only readers and the type declarations). The documented exemption is therefore unreachable.
- **source-verified** the tool discards the settlement result: the engine returns `efficacyFactor`, `nutrients`, `finishedKg`, `lostKg` and `costCents` (`src/farmbench/engine/manure-storage.ts:1144-1151`), but `manage_manure action:apply` returns `{ id }` only (`src/farmbench/tools/registry/manure-storage.ts:354-359`). An agent cannot see whether the winter or setback cut applied.
- **source-verified** a compost application writes no `ManureApplicationRecord`: only `apply_manure` appends to `compliance.manureApplicationRecords` (`src/farmbench/tools/registry/manure.ts:808`). Compost nutrients reach the soil but are invisible to `get_manure_applications` and to MMP filings that list covered application ids (`src/farmbench/tools/registry/compliance.ts:200-204`).
- **source-verified** the apply path charges the full commercial compost amendment price (4,200 cents/acre, `src/farmbench/engine/soil-amendments.ts:28-37, 277-301`) for farm-made compost, while `apply_manure` books no spreading cost at all (`manure.ts:819` reports it `not_modeled`). Two manure-application paths price labour differently.
- **source-verified** a second windrow applied to the same field on the same day is consumed, but `applySoilAmendment` treats the repeat as an idempotent no-op (`src/farmbench/engine/soil-amendments.ts:251-263`), so the second windrow's amendment record is silently lost.

## Fix

- Give `DailyWeather` (or a state seam) an actual snow-cover value and pass it to both spread paths; until then the tool description must not advertise snow inputs, and `frozenGroundAndSnowCoverChecks` must not report `modeled` (`src/farmbench/tools/registry/manure.ts:820, 846`).
- Add a variance request path: a `file_report`/compliance action that appends a bounded `ManureVarianceRecord` with an engine-derived id and the issuance year/day, or delete `manureVariances` and document that winter spreading cannot be exempted.
- Forward the engine result fields in the apply branch (`src/farmbench/tools/registry/manure-storage.ts:354-359`).
- Append a `ManureApplicationRecord` (or a dedicated compost record) in `applyFinishedCompost`, with the feedstock profile and the efficacy factor, so the MMP authority sees it.
- Charge a spreading cost instead of the retail amendment price, or document why the retail price is the intended basis; reuse one cost authority with `apply_manure`.
- Refuse or explicitly account a second same-day windrow on the same field.

## Evidence

**source-verified** = read in this checkout. No runtime probe was run.

# Stage 1 — Identity and catalog (`grass_fed`)

## Verdict

**Fully functional** (source-verified; runtime not re-probed).

## Scope

Confirm `grass_fed` loads from the certification catalog with a grass-fed premium, that `get_certifications` (and the observation/sales surfaces) expose it, and that the 365-day reachability statement is honest — a multi-year transition cannot certify in one season.

## Evidence matrix

| Claim | Evidence (file#symbol) | Class |
|---|---|---|
| Catalog row `grass_fed` exists with category `grass_fed`, `transition_years: 0`, `premium_pct: 10`, `fee_cents_per_acre: 1200`, `annual_record_requirement: 1` | `src/farmbench/catalog/data/certifications/certifications.json` row `grass_fed` | source-verified |
| Product scope is the four grazed ruminant products `milk`, `wool`, `cull-cow`, `lamb`; feed-crop `crop_ids` are declared but cannot pay | catalog row; `src/farmbench/engine/certifications.ts#certificationCoversCrop` | source-verified |
| `grass_fed` is reachable in-year; `organic` (3-year) is not | `#certificationUnreachableThisRun` (`transition_years * 365 > 365 - clock.day`); `#certificationActivationNote` | source-verified |
| A definition with a multi-year transition always returns `CONFIRM_REQUIRED` unless `confirm: true` | `src/farmbench/tools/registry/certification.ts` `apply_certification` | source-verified |
| The transitional profile is in the catalog, so `certificationsWithTransitional` adds no shadow row | catalog row `organic_transitional`; `#certificationsWithTransitional` | source-verified |
| `get_certifications` is a single registry entry, always visible, and reports `grass_fed` terms | `certificationToolEntries` order 77, phase `'*'`, readOnly; `availableToolsForState` (no prerequisite) | source-verified |
| Catalog coverage is exposed as `eligibleCrops: []` / `eligibleProducts: [milk, wool, cull-cow, lamb]` for a livestock program | `get_certifications` handler; `#certificationCoversCrop` returns false for all `crop_ids` of a `grass_fed` definition | source-verified |
| `get_programs` returns FSA/CRP program readout only; it does **not** list certification programs | `src/farmbench/tools/registry/observe.ts` `get_programs` (order 30) | source-verified |
| Sales observation lists every catalog program (`availablePrograms`) including `grass_fed` and `reachableThisRun: true` | `src/farmbench/engine/observe-views.ts#buildSalesObservationSlices` | source-verified |
| Certification hub depends on the published observation, not a second authority | `lat.md/web-client.md` (Certification hub) | committed-artifact |

## End-to-end trace

| Link | Symbol | Class |
|---|---|---|
| Public read tool/action | `get_certifications` (order 77, `domain: 'certification'`, `action: 'get_certifications'`, phase `'*'`, `readOnly: true`) | source-verified |
| Schema | none authored → closed fallback read schema from `input-schema-fallbacks.ts`; no mutating args accepted | source-verified |
| Registration | `src/farmbench/tools/registry/certification.ts#certificationToolEntries` → `TOOL_REGISTRY`; single occurrence; not a placeholder | source-verified |
| Availability predicate | `#availableToolsForState` — `isAgentAdmitted` only; no prerequisite/domain gate; visible in every phase | source-verified |
| Handler | `certificationToolEntries[2]` `invoke` | source-verified |
| Engine mutation | none (read-only) | source-verified |
| Scheduler/Night | none required | source-verified |
| Persisted state | `extendedSystems.certifications.applications`, `programsState.applications` markers (`cert_audit_skipped:`) | source-verified |
| Observation/alert | `src/farmbench/engine/observe.ts#Observation` → `grassFedCertification`; `buildSalesObservationSlices.'credentials'.availablePrograms` | source-verified |
| Ledger/NAV | none (read-only) | source-verified |
| Catalog terms | `catalog/data/certifications/certifications.json` `grass_fed`; `#CertificationDefinition` | source-verified |

## Reachability arithmetic (source-derived bound)

- `certificationUnreachableThisRun(grass_fed, clock)` = `0 × 365 > 365 - day` → always `false` for any day 1..365.
- `certificationUnreachableThisRun(organic, clock)` = `3 × 365 > 365 - day` → always `true` in a 365-day horizon, so `apply_certification` emits `CONFIRM_REQUIRED` without `confirm: true`.
- Opening scenario (`buildStartingState`) has no pasture, no forage stand, and only a layer herd, so `grass_fed` is not *initially* eligible; it becomes eligible after `buy_livestock` with `housing: 'range'` (sheep/dairy_cow are purchasable species) or after a forage stand is planted (`alfalfa`/`cover_mix`, both in `FORAGE_CROPS`) and a field work order exists. This is an in-year reachable path, not a hidden one.

## Notes

- `get_programs` intentionally owns FSA/CRP only; the prompt's `get_certifications`/`get_programs` phrasing is satisfied by `get_certifications` (plus the observation card). Not a defect.
- The catalog row's `product_ids` reference `cull-cow`/`lamb`, which are produced by `process_livestock` (species map) and by `sell_product`; `milk` and `wool` are `sell_product` products. See stage 4.
- No duplicate or shadow registry entry exists for the certification tools (one `name: 'apply_certification'`, `'log_certification_record'`, `'get_certifications'`).
- Defects found in this stage: none.

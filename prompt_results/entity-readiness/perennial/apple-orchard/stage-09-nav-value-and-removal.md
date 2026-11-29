# Stage 9 — NAV, value and removal — Apple orchard block

Verdict: **Partially functional** (documentation drift only). Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Value | `perennialBlockValueCents = max(1, round(acres × 1,800,000 × costFactor))` (`engine/perennial-blocks.ts:184-197`). | source-verified |
| NAV | Structure added at condition 100 (`:272-279`) contributes to `computeNav`, but `structuresWearNight` (`finance/household-night.ts:25-33`) decays condition every 30 days via `applyStructureConditionWrite` (`machinery.ts:436-445`); NAV declines with wear — P-08 premise stale. | source-verified |
| Removal | `removeBlock` (`:648-710`) deletes exactly `PERENNIAL-<fieldId>`, credits `salvageValueCents = structure.resaleValueCents` once with `salvageBasis: 'structure-resale'`; no age term (P-06). | source-verified |
| Symbol exposure | `blockStructureId` private (`engine/perennial-blocks.ts:179-181`, P-05); id projected via `data.navAssetId` (`:292`). | source-verified |
| Capacity gate | 3 owner hours only with `wellbeing` seam; absence disclosed (P-04 fixed). | source-verified |

Findings: **P-05, P-06, P-08** (all Low documentation/symbol drift). Anchors: `perennial-blocks.ts#perennialBlockValueCents`, `#removeBlock`, `#blockStructureId`; `finance/household-night.ts#structuresWearNight`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

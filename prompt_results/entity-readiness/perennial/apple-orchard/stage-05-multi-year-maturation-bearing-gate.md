# Stage 5 — Multi-year maturation and the bearing gate — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Gate | `harvestBlock` computes `age = yearIndex − establishedYearIndex + 1` and returns `NOT_BEARING` while age < 4 (`engine/perennial-blocks.ts:476-477`). | source-verified |
| Arithmetic | With bearing 4, a block established in year 0 cannot bear within a single 365-day run — source-derived impossibility. | source-verified (arithmetic) |
| Disclosure | `get_perennial_profiles` sets `noMonetizationPath: true`, `yearsToBearing: 4`, `inHorizonSaleOutlet: null` (`tools/registry/perennial-blocks.ts:495-498`); `get_perennial_status` sets `paybackBeyondHorizon` and warning (`:556-572`). | source-verified |
| Honesty | No fake in-year harvest via the public handler; block is a capital/NAV play (P-07). | source-verified |

Findings: P-07 (disclosure, not a defect). Anchors: `perennial-blocks.ts#harvestBlock`, `#PERENNIAL_PROFILES`; `tools/registry/perennial-blocks.ts#get_perennial_profiles`, `#get_perennial_status`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

# Stage 5 — Multi-year maturation and the bearing gate — Grape vineyard block

Verdict: **Fully functional (source-verified)**. Entity: `grape`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Gate | `harvestBlock` computes `age = yearIndex − establishedYearIndex + 1` and returns `NOT_BEARING` while age < 3 (`engine/perennial-blocks.ts:476-477`). | source-verified |
| Arithmetic | With bearing 3, a block established in year 0 cannot bear within a single 365-day run. | source-verified (arithmetic) |
| Disclosure | `get_perennial_profiles` publishes `noMonetizationPath: true`, `yearsToBearing: 3`, `inHorizonSaleOutlet: null` (`tools/registry/perennial-blocks.ts:495-498`); `get_perennial_status` publishes `paybackBeyondHorizon` and warning (`:556-572`). | source-verified |
| Honesty | No fake in-year harvest through the public handler; capital/NAV play (P-07). | source-verified |

Findings: P-07 (disclosure). Anchors: `perennial-blocks.ts#harvestBlock`; `tools/registry/perennial-blocks.ts#get_perennial_profiles`, `#get_perennial_status`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

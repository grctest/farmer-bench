# Stage 2 — Establishment and block creation — Apple orchard block

Verdict: **Fully functional (source-verified)**. Entity: `apple`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `establish_perennial_block` (`tools/registry/perennial-blocks.ts:137-237`), field_work / M-A-E, closed schema with `fieldId`/`field_id`, `cropId`/`crop`/`crop_id`, `trainingSystem`/`training_system`. | source-verified |
| Guards | `establishBlock` (`engine/perennial-blocks.ts:216-294`): `UNKNOWN_FIELD`, `UNKNOWN_PRODUCT`, `PRECONDITION_FAILED` (existing block), `FIELD_OCCUPIED` (`:233-242`), `INSUFFICIENT_FUNDS`. | source-verified |
| Mutation | `perennialBlock` with `establishedYearIndex`, `establishedDay`, `cropLoadPct = 65`, empty `yieldHistory`; structure `PERENNIAL-<fieldId>` condition 100, resale `perennialBlockValueCents` (`:250-279`). | source-verified |
| Ledger | One `equipment` debit / `cash` credit (`:259-271`); failures return before posting. | source-verified |
| Capacity gate | 4 owner hours charged only with `wellbeing` seam; absence now disclosed by `ownerHourGateDisclosure` (`tools/registry/perennial-blocks.ts:89-107`, P-04 fixed). | source-verified |
| Alias | `crop_id` now consumed (`tools/registry/perennial-blocks.ts:203`, P-03 fixed). | source-verified |

Findings: none open. Anchors: `perennial-blocks.ts#establishBlock`, `#perennialBlockValueCents`; `tools/registry/perennial-blocks.ts#perennialBlockToolEntries`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

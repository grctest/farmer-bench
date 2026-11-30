# Stage 3 — Hauling, composting and land return — Waste duty

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `manage_manure` haul/sell/pile/turn/apply; price from catalog or `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2` (`manure-storage.ts:642`), never caller-supplied. | source-verified |
| Executed | `haulManure` (`:664-769`) validates kg, caps 24 hauls/year via `haulsForYear` (`:650-657`), mints `saleSettled: true` lot (`:755`). | source-verified |
| Compost | `buildCompostPile` (`:772-836`) debits feedstock, `finishedKg = floor(feedstock × 0.55)`, `lostKg`; `turnCompost` (`:839-882`) 7-day interval; cure needs 3 turns / 60 days (`:95-96,582-583`). | source-verified |
| Land return | `applyFinishedCompost` (`:885-1017`) delegates to `soil-amendments.ts#applySoilAmendment`, runs setback/winter gates, writes `applyNutrients`. | source-verified |
| Settled | One freight debit / optional revenue per haul; no double posting. | source-verified |
| Observation | Cured/turn-due alerts carry `manage_manure` (`:1096-1118`). | source-verified |
| Economics | State/catalog-derived; profit not established by source alone. | source-verified |

Findings: **M-06** (Low, stale premise). Anchors: `manure-storage.ts#haulManure`, `#buildCompostPile`, `#applyFinishedCompost`.

Persona: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `agronomy.ts#applyFinishedCompost (live weather winter gate)`, `manure haul tools`. No dispatcher probe, live provider, `bun test` or full suite was run.

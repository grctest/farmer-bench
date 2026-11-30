# Stage 3 — Hauling, composting and land return — MMP compliance

Verdict: **Partially functional**. All evidence **source-verified** against current `src/`.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `manage_manure` actions `haul`/`sell`/`pile`/`turn`/`apply` (`tools/registry/manure-storage.ts`); price from catalog product or `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2` (`:642`), never caller-supplied. | source-verified |
| Executed | `haulManure` (`:664-769`) validates kg against facility level, caps 24 hauls/crop year via `haulsForYear` (`:650-657`), charges freight and mints an already-settled lot (`saleSettled: true`, `:755`) so bulk resale cannot double-credit. | source-verified |
| Compost | `buildCompostPile` (`:772-836`) debits feedstock, records species, `finishedKg = floor(feedstock × 0.55)` and `lostKg`; `turnCompost` (`:839-882`) enforces a 7-day interval; cure needs `COMPOST_TURNS_REQUIRED = 3` and `COMPOST_CURE_DAYS = 60` (`:95-96,582-583`). | source-verified |
| Land return | `applyFinishedCompost` (`:885-1017`) requires `windrow.cured`, delegates to `soil-amendments.ts#applySoilAmendment` (`:900`), then runs setback/winter gates, computes species nutrients and writes `applyNutrients` into field soil; windrow removed once. | source-verified |
| Settled | One freight debit / optional revenue credit per haul via `pay`; compost apply carries the shared amendment cost; no second cash posting. | source-verified |
| Observation | Cured/turn-due alerts carry `manage_manure` as enabling tool (`:1096-1118`). | source-verified |
| Economics | Haul price, freight and compost shrink are state/catalog-derived; positive profit not established by source alone. | source-verified |

## Findings touching this stage

- **M-06 (Low, open)** — prompt identity premise stale (three distinct tables).

## Source anchors

`manure-storage.ts#haulManure`, `#buildCompostPile`, `#turnCompost`, `#applyFinishedCompost`; `soil-amendments.ts#applySoilAmendment`.

Persona/evidence: seed `audit-batch-044`, ruleset `standard`, standard opening, 365-day horizon + replay (analytical). **runtime-probed: none**.

## Renewal (current source)

Renewed 2026-11-30 by direct source read: **Fully functional on current source**. Current authority/authorities: `agronomy.ts#applyFinishedCompost (live weather winter gate)`, `manure haul tools`. No dispatcher probe, live provider, `bun test` or full suite was run.

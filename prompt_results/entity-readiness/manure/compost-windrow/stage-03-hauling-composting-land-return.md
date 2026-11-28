# Stage 3 — Hauling, composting and land return — Compost windrow

Verdict: **Partially functional**. Entity: `compost windrow`. All evidence below is **source-verified** against current `src/` unless noted.

## Complete trace and evidence matrix

| Gate | Current implementation (exact symbol) | Evidence |
|---|---|---|
| Exposed | `manage_manure` actions `haul`/`sell`/`pile`/`turn`/`apply` (`tools/registry/manure-storage.ts:105-198`); price from catalog product `manure` or `MANURE_PROVISIONAL_CENTS_PER_KG = 1.2`, never caller-supplied. | source-verified |
| Executed | `haulManure` (`manure-storage.ts:592-688`) validates kg against facility level, caps 24 hauls per crop year via `haulsForYear`, computes freight and mints an already-settled lot (`saleSettled: true`) so bulk resale cannot double-credit. | source-verified |
| Compost | `buildCompostPile` (`:691-746`) debits feedstock and records `feedstockSpeciesId`, `finishedKg = floor(feedstock × COMPOST_FINISHED_SHARE = 0.55)` and `lostKg`; `turnCompost` (`:749-792`) enforces a 7-day interval; cure requires `COMPOST_TURNS_REQUIRED = 3` and `COMPOST_CURE_DAYS = 60` (`:94-96,520-521`). | source-verified |
| Land return | `applyFinishedCompost` (`:795-926`) requires `windrow.cured`, delegates to `soil-amendments.ts#applySoilAmendment`, then runs the setback/winter gates, computes species-based nutrients and writes `applyNutrients` into the field's soil; the windrow is removed exactly once. | source-verified |
| Settled | One freight debit / optional revenue credit per haul via `pay`; compost apply carries the amendment cost from the shared soil path; no second cash posting. | source-verified |
| Observation | Cured and turn-due alerts carry `manage_manure` as next tool (`:1005-1027`). | source-verified |
| Economics | Haul price, freight and compost shrink are state/catalog-derived; positive profit is not established by source alone. | source-verified |

## Findings touching this stage

- **M-07 (Medium, open)** — Compost turn/cure labour is recorded but never charged or capacity-gated. Fix: Add an owner-hour gate and a `labour` debit to the `pile`/`turn` actions in `tools/registry/manure-storage.ts`, mirroring `chargePerennialHours`.
- **M-06 (Low, open)** — Prompt identity premise is stale: facility, species and duty tables are distinct. Fix: In audit prompts and facing docs, name `MANURE_STORAGE_KINDS` as the sole pricing/capacity authority for compost windrow, with `MANURE_PROFILE_BANDS`/`WASTE_DUTY_REGULATIONS` identified as separate species and duty tables.

## Source anchors

- `src/farmbench/engine/manure-storage.ts#MANURE_STORAGE_KINDS` (compost windrow: 8,000 (parent facility kind)c fine, parent kind ratec/kg capacity)
- `src/farmbench/engine/manure-storage.ts#advanceManureStorageNight` / `#haulManure` / `#applyFinishedCompost`
- `src/farmbench/engine/compliance.ts#sweepMmpDeadlines`; `src/farmbench/engine/observe-alerts.ts#NOTICE_TOOL_BY_CODE`
- `src/farmbench/engine/state/invariants-extra.ts#assertManureStorageState`; `src/farmbench/engine/state/manure-invariants.ts#assertManureManagementPlanState`

Persona and evidence posture: fixed seed `audit-batch-044`, ruleset `standard`, opening state `standard` (two catalog manure facility instances, optional `manureStorage` seam registered by the agent), horizon one 365-day crop year with a second-year replay for durability. All findings below are **source-verified** against the current working tree (HEAD `b22a8a34`, source mtimes 2026-11-28). Dispatcher paths were **not re-probed**: no fixed-seed public-dispatcher probe was authorized. Prior reports in this folder are dated **committed-artifact** evidence (2026-11-27 18:45) used only to preserve finding IDs and suggest probes; they do not establish current status. Success at runtime is never claimed from source alone.

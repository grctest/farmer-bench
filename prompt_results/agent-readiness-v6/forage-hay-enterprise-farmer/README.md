# Forage-and-hay enterprise farmer — audit index (source-only)

- Prompt: `prompts/scenario-prompts/23-forage-hay-enterprise-farmer.md`
- Audit method: manual source trace only (`read`/`glob`/`grep`, `lat locate` attempted). No bash, no tests/lint/typecheck/`lat check`, no scripts, no live provider, **runtime not re-probed**.
- Planned run identity recorded for every matrix: **seed 1 (planned, not executed) · single-ruleset baseline (README.md) · default opening farm state as exposed by `get_field_status`/`manage_forage action=status` (not executed) · 365-day horizon**.
- Evidence labels: **source-verified** / **committed-artifact** / **historical** as in prompt §1.

## Verdict

**Partially functional** (source-only; runtime success is **not** claimed).

- **Technical support: Partially functional.** The loop traces end-to-end through live callers: single `manage_forage` registration (`schedule|test|budget|status`) → `createOperationWorkOrder` with `forage_field` effect → scheduler completion → `applyForageWorkOrderCompletion` (mow creates windrow, rake +2 quality, bale mints provenance + ordinary `hay` inventory lot with typed blocked-order recovery) → Night `advanceForageNight` via `labor-system.ts#runNightDomainPasses` (cure, spoilage, combustion, delayed tests, budget closure) → home-herd consumption via ordinary inventory (`topUpWinterReserve`) → `sell_forage` at catalog price with RFV adjustment, lien/hold gates, and provenance synchronization in `sellSpotLot`. Stored hay enters NAV once, as inventory value. Defects are localized: barn spoilage floors to zero for typical lots (F23-02), a second lab test compounds RFV (F23-04), mow completion can fail silently (F23-03), emergency feed purchase has no affordability gate (F23-05).
- **Economic viability: Not established.** No fixed-seed persona run was executed. Source prices: hay catalog 18 ¢/kg against bale book values derived from quality/moisture/pricing factors (floor 6 ¢/kg), lab test 4,500 ¢, storage 0–2 ¢/kg one-off at bale, emergency feed at nominal 30 ¢/kg. Whether a seed-1 hay season nets positive after mow/rake/bale work-order costs requires a run; generic reference profitability is not persona evidence.

## Stage documents

| # | Stage | Document | Gate verdict (source) |
|---|---|---|---|
| 1 | Orientation | [01-orientation.md](01-orientation.md) | Pass (phase friction F23-07) |
| 2 | Establishment | [02-establishment.md](02-establishment.md) | Pass |
| 3 | Cutting and curing | [03-cutting-and-curing.md](03-cutting-and-curing.md) | Partial (F23-03) |
| 4 | Baling and storage | [04-baling-and-storage.md](04-baling-and-storage.md) | Partial (F23-02) |
| 5 | Budget, labs, and use | [05-budget-labs-and-use.md](05-budget-labs-and-use.md) | Partial (F23-04/F23-05) |
| 6 | Sale | [06-sale.md](06-sale.md) | Pass (F23-01 residual + F23-06, Low) |
| 7 | Profit and repeatability | [07-profit-and-repeatability.md](07-profit-and-repeatability.md) | Partial; economics not established |

Supporting: [findings-and-fixes.md](findings-and-fixes.md), [verification.md](verification.md).

## Prior-lead status (historical → re-verified)

- Prompt closing note "Still open (High): F23-01 — `sell_forage` takes `cropId` from caller input and ignores the lot's persisted `storageQuality.cropId`" — **resolved for provenance lots in current source**: `src/farmbench/tools/registry/markets.ts` `sell_forage` invoke (lines 662–674) prefers `lot.storageQuality.cropId`, falls back to the caller value, and reports a mismatched caller crop in `ignoredArgs`. A narrow residual remains for hay lots **without** provenance storage quality (e.g. emergency-feed lots), where the caller crop is accepted silently — tracked as F23-01 (Low, residual) in findings-and-fixes.md. The prompt's "Resolved since audit: none" is not adopted; status was re-derived per trace.
- Prompt §4 names `src/farmbench/engine/forage.ts#FORAGE_STORAGE`; current owner is `src/farmbench/engine/forage-constants.ts#FORAGE_STORAGE`, re-exported from `forage.ts` (lines 146–151). Symbol exists via re-export; recorded in verification.md, not as a product finding.

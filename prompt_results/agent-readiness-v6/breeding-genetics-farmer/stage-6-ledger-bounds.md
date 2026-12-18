# Stage 6 — Ledger bounds (get_genetics cursor/limit, cap, IDs, offspring at birth)

**Stage verdict:** Partially functional. The 400-record cap, archival order, high-water IDs and paging are implemented; offspring records are written at parturition and at Night detail births. Two defects: `appendGeneticsRecord` has no ID dedupe (BG-M2), and calving mints head without book value (BG-H4, economic). Evidence: source-verified.

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_genetics` provider schema includes `cursor`, `limit`, `herd_id` (commit artifact `docs/reference/tools/genetics.json`). **committed-artifact** |
| Reachable | Pass | Phase `*`, `readOnly`, no livestock-only gate; defaults to first herd when `herdId` omitted. **source-verified** |
| Executed | Pass | `getGeneticsStatus` slices `ledger.slice(cursor, cursor+limit)` with `limit` default 50 capped 200, returns `ledgerTotal` and `ledgerCursor` (`registry-livestock-depth.ts#getGeneticsStatus` 962–983). **source-verified** |
| Effective | Pass | `geneticsStatusForHerd` filters by `herdId` from real `state.genetics.records` (`livestock-cohorts.ts#geneticsStatusForHerd` 1064–1079). **source-verified** |
| Observable/recoverable | Pass | `ledgerCursor` drives next page; `activeHead`, `pedigreeDepthCap` published. **source-verified** |
| Settled/durable | Partial | Cap/archival correct, but no duplicate-ID guard; offspring EPDs only carry `birth_weight` from `expressEpd` (weaning/yearling absent), so growth EPDs cannot settle later (BG-H2). **source-verified** |
| Repeatable/economical | Partial | High-water sequence survives pruning; duplicate append is possible. |

## Complete trace

- **Public tool / action / schema:** `get_genetics(herdId|herd_id, cursor, limit)`.
- **Registration / availability:** `advancedSystemsToolEntries#geneticsTool` order 116, domain `genetics`, phase `*`, readOnly. **source-verified**
- **Handler:** `registry-livestock-depth.ts#getGeneticsStatus` → `livestock-cohorts.ts#geneticsStatusForHerd`.
- **Engine mutation / writers:**
  - Cap: `GENETICS_LEDGER_CAP = 400` (`livestock-cohorts.ts:73`). `appendGeneticsRecord` (994–1013) appends, then removes `dead`/`sold`/`culled` records first, else shifts the oldest. **source-verified**
  - Stable IDs: `nextGeneticsRecordSequence` (1017–1031) derives the next suffix from the highest retained record for a prefix; used by purchase writer (`registry-livestock-sales.ts#buyLivestock` 2294–2295, id `${herdId}-P<year>-<day>-<seq>-<head>`) and others. **source-verified**
  - Offspring at birth (CIP): `parturitionLivestock` → `livestock-cohorts.ts#writeHerdCalvingGenetics` (1422–1469) → `calveAnimals` (1316–1420) builds newborns with sire/dam ids, `epds: {birth_weight: epd}` via `expressEpd` (1040–1061), `inbreedingCoefficient`, and appends them. **source-verified**
  - Offspring at Night (detail): `livestock-detail-tick.ts#advanceHerdDetail` appends `birthGenetics` (523–525) and `appendDeltaGenetics` generic rows for uncovered births/deaths (168–202). Night `advanceHerdGestation` adds `head` but no genetics row itself; detail tick covers the remainder. **source-verified**
  - Sire bank: `breedLivestock` appends a catalog sire record with detached EPDs when a catalog `sireId` resolves (`registry-livestock-husbandry.ts:621–637`). **source-verified**
- **Scheduler / Night caller:** detail-birth genetics are written by `advanceHerdDetail` on the Night/detail tick; `advanceHerdGestation` supplies the head gain. **source-verified**
- **Persisted state / invariants:** `state.genetics.records`; no invariant specifically on duplicate ids or per-head EPD completeness (invariant hub checks general state shape). **source-verified**
- **Observation / alert:** `get_genetics` pages the ledger; no genetics-specific alerts. **source-verified**
- **Ledger / NAV settlement:** none directly (genetics records are inputs to auction adjustment and dairy peak yield). **source-verified**
- **Evidence class:** source-verified.

## Notes

- `appendGeneticsRecord` does not check whether a record id already exists before pushing (`livestock-cohorts.ts#appendGeneticsRecord` 998–1012). Repeated parturition/buy calls with equal derived ids can produce duplicate rows, skewing `geneticsBookValueAdjustment` averages and consuming the 400-record budget — BG-M2. **source-verified**
- `expressEpd` returns a single scalar stored as `birth_weight` (`livestock-cohorts.ts#calveAnimals` 1413); weaning/yearling EPDs are not stored on offspring rows. Even if growth EPDs were forwarded to `advanceAnimalsGrowth`, the multiplier would be neutral because those traits are zero (BG-H2). **source-verified**
- Large-herd continuation: purchase and calving writers both call `appendGeneticsRecord`, so the cap/archival path keeps recording; `get_genetics` limit caps a page at 200 and exposes `ledgerCursor`. **source-verified**

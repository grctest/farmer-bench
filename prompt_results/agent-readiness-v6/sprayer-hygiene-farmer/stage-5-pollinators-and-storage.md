# Stage 5 — Pollinators and storage

**Goal:** `manage_sprayer action=notify` / `inventory` / `status` (`M/A/E`) — field/apiary notice identity, 30-day validity, storage expiry/efficacy, alerts, and how notices modify bloom-spray outcomes. Verify unknown apiary / expired notice cannot be treated as coverage and storage arithmetic survives year rollover.

**Evidence parameters:** seed — none exercised; ruleset — `realism_v1`; opening — canonical catalog opening; horizon — 365 days; no dispatcher probe. Evidence class: `source-verified`.

## Public surface trace

| Gate | Tool / schema | Handler | Engine mutation | Persisted / invariants | Observation | Ledger |
|---|---|---|---|---|---|---|
| Notify pollinators | `manage_sprayer action=notify`; `fieldId`/`field_id`, `apiaryId`/`apiary_id` (alias `siteId`) | `notifyPollinators(state, fieldId, apiaryId, clock)` | filters live notices (≤30 days), appends `PollinatorNoticeRecord{id, fieldId, apiaryId, yearIndex, day}`; id `POLL-<y>-<d>-<field>-<suffix>` | `NOT_FOUND` when hygiene seam absent; `UNKNOWN_FIELD` when field absent; capped at `MAX_POLLINATOR_NOTICES = 12`; `apiaryId` never validated | status reports only the notice *count* (SH-09) | none (free) |
| Coverage query | `pollinatorNoticeActive(state, fieldId, clock)` | matches on `fieldId` and absolute-day window only | — | — | returned in `spray_field` create data; drives `bloomWithoutNotice` in `crop-operations.ts` and `coordinated` in `bees.ts` | — |
| Storage | `manage_sprayer action=inventory` | `inventoryPesticide` | see stage 2 | see stage 2 | expired → alert | debit/credit |
| Storage efficacy | `storageEfficacyFactor(state, productId, clock)` | weights each record by `quantityL`; factor `1` until `expiry`, then `max(0.5, 1 − (now−expiry)/180)` | — | used by `sprayEfficacyMultiplier` on every spray of that product | exposed in `status.storage[].efficacy` | — |

## Behaviours verified

| Check | Result | Evidence |
|---|---|---|
| 30-day validity window | yes — absolute-day arithmetic; expired notice not counted | `source-verified` |
| Year-rollover safe | yes for both notice and storage ordinals (`year*365 + day`) | `source-verified` |
| Unknown field refused | yes (`UNKNOWN_FIELD`) | `source-verified` |
| **Unknown apiary accepted** | **yes** — no apiary catalogue/state lookup; `apiaryId` is an arbitrary string and is never re-read by `pollinatorNoticeActive`. Any stored `apiary`/`beekeepers` identity, a typo, or `""` counts as full bloom-spray coverage (SH-01) | `source-verified` |
| Bloom-spray coverage effect | discount of 10 % on efficacy (`bloomWithoutNotice ? 0.9 : 1` in `applySprayWorkOrder`) and `coordinated` removes the drift-exposure branch in `bees.ts` | `source-verified` |
| Notice identity uniqueness | suffix from live notices; id includes year/day/field; bounded to 12; invariant does not assert uniqueness (SH-12) | `source-verified` |
| Storage expiry alert | `now > expiry → sprayerhygiene:expired:<product>` | `source-verified` |
| Storage efficacy direction | only ever ≤ 1 (a penalty); skipping `inventory` keeps factor 1 forever, so the mechanic is not a required control (SH-02) | `source-verified` |
| Status read parity | `contaminationByField`/`contaminationByMachine`/`storage` published; notice identity, expiry, `quantityL`, `expiryYearIndex` hidden (SH-09) | `source-verified` |
| Invariant coverage | `notices` cap and unique-id are not validated (SH-12) | `source-verified` |

## Stage verdict

**Not functional (compliance).** Notice validity and year-rollover arithmetic are right, but the notice obligation has no identity check: any apiary id buys coverage, and `pollinatorNoticeActive` never consults which apiary was notified (SH-01). Storage is advisory-only and unlinked to inventory (SH-02), and its state is under-disclosed (SH-09).

## Relevant source symbols

`src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` · `#pollinatorNoticeActive` · `#inventoryPesticide` · `#storageEfficacyFactor` · `#sprayEfficacyMultiplier` · `#POLLINATOR_NOTICE_VALID_DAYS` · `#MAX_POLLINATOR_NOTICES` · `#STORAGE_EFFICACY_HALF_LIFE_DAYS` · `src/farmbench/engine/crop-operations.ts` (bloomWithoutNotice) · `src/farmbench/engine/bees.ts` (`coordinated` at ~1292 and ~1875)

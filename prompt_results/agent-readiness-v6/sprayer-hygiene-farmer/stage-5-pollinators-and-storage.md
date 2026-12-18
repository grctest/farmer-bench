# Stage 5 — Pollinators and storage

Beekeeper notices and pesticide storage: notice identity and validity, storage expiry and
efficacy, alerts, and how notices modify bloom-spray outcomes.

Evidence basis: seed: none drawn (source-only audit; no dispatcher probe authorized) · rulesetId: realism_v1 · opening scenario: standard · horizon: 365 days (1,460 ticks)

## Surface traced

| Element | Public tool/action and exact schema | Registration / availability predicate | Handler | Engine mutation | Scheduler/Night caller | Persisted state and invariants | Observation / alert | Ledger / NAV settlement | Exact source symbol | Evidence class |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Notify beekeepers | `manage_sprayer action=notify`, args `fieldId`/`field_id`, `apiaryId`/`apiary_id`/`siteId` | single entry `order 93.1`, `field_work`, `M/A/E` | case `notify` | `notifyPollinators` requires the hygiene seam and an existing field, checks `MAX_POLLINATOR_NOTICES` (12), then appends `PollinatorNoticeRecord {id: 'POLL-<year>-<day>-<field>-<length>', fieldId, apiaryId, yearIndex, day}`. `apiaryId` is stored but never validated. | none | `SprayerHygieneState.notices`; invariant does not validate notices at all | status reports only the count | none | `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators`, `#MAX_POLLINATOR_NOTICES` | source-verified |
| Notice validity | read by bee settlement and spray efficacy | n/a | `pollinatorNoticeActive` | computes `now = yearIndex*365 + day`; requires `notice.fieldId === fieldId`, **`notice.yearIndex === clock.yearIndex`**, `now >= start`, `now - start <= POLLINATOR_NOTICE_VALID_DAYS` (30) | bees Night/day tick; spray completion | read-only | none | `src/farmbench/engine/sprayer-hygiene.ts#pollinatorNoticeActive`, `#POLLINATOR_NOTICE_VALID_DAYS` | source-verified |
| Notice effect on bees | apiary settlement | apiary domain | `bees.ts` colony update and contract settlement | `coordinated` suppresses drift health loss and beekeeper fallout for the field | `createApiarySystem` / Night | reads notices by field id | colony health and contract readouts | honey/pollination economics | `src/farmbench/engine/bees.ts` (lines ~1195, ~1747) | source-verified |
| Notice effect on spray | `spray_field` completion | field work | `applySprayWorkOrderCore` | `pollinatorCovered` removes a 10% efficacy cut when the stand is flowering and the farm has colonies (`bloomWithoutNotice`); it does **not** change the label `POLLINATOR` block | completion | read-only | `createSprayWorkOrder` data field `pollinatorNoticeActive` | efficacy only | `src/farmbench/engine/crop-operations.ts#applySprayWorkOrderCore` (lines 1072–1082) | source-verified |
| Storage expiry | `manage_sprayer action=inventory` | same entry | `inventoryPesticide` | `expiryYearIndex: clock.yearIndex`; `expiryDay: min(365, clock.day + max(1, floor(shelfLifeDays)))` | none | `PesticideStorageRecord`; invariant requires expiryDay 1..365 | expired records alert | 1,200 cents/L or catalog base price debit | `src/farmbench/engine/sprayer-hygiene.ts#inventoryPesticide` | source-verified |
| Storage efficacy | `manage_sprayer status`; spray efficacy | n/a | `storageEfficacyFactor` | filters storage by product and `quantityL > 0`, weights each record's factor by quantity: 1 before expiry, else `max(0.5, 1 − overdueDays/180)` | spray completion and agronomy | read-only | status shows per-record `efficacy` | efficacy only | `src/farmbench/engine/sprayer-hygiene.ts#storageEfficacyFactor`, `#STORAGE_EFFICACY_HALF_LIFE_DAYS` | source-verified |
| Storage alerts | observation | when the seam exists | `sprayerHygieneAlerts` | one alert per expired record, id `sprayerhygiene:expired:<productId>` | Night tick | read-only | medium severity, no enabling tool | none | `src/farmbench/engine/sprayer-hygiene.ts#sprayerHygieneAlerts` | source-verified |

## Behaviour verified against the brief

- **Field/apiary notice identity:** the notice id names the field and the array length; the
  `apiaryId` is write-only. No consumer ever reads it, and any string is accepted, so an
  invented apiary provides exactly the same coverage as a real colony (re-derived H-36-1).
- **30-day validity:** broken at the year boundary by the `notice.yearIndex === clock.yearIndex`
  clause. A notice filed on day 350 covers only 15 days; one filed on day 1 covers 30.
  The validity check also remains true after every colony on the field is sold or moved,
  because apiary state is never consulted.
- **Storage expiry/efficacy:** expiry is truncated at day 365 of the storing year, so the
  documented 365-day default shelf life is only 365 days when stored on day 1; storing on day
  200 gives 165 days. No storage record is ever consumed or removed, so efficacy falls
  permanently for that product id after expiry regardless of which inventory lot is sprayed.
- **Alerts:** expired storage only; no alert for notices expiring, storage expiring soon, or
  remaining record capacity. Duplicate ids for two expired records of the same product.
- **Bloom-spray outcomes:** the notice mitigates colony damage and removes a 10% efficacy cut,
  but it cannot clear the label `POLLINATOR` hard block, and under the actual default policy
  (strict) a bloom spray with farm colonies is refused before any notice can help (SHF-10).

## Gate assessment

| Gate | Verdict | Evidence |
| --- | --- | --- |
| Exposed | Partial | `notify` cannot be expressed natively: `field_id` and `apiary_id` are absent from the provider schema (SHF-21). |
| Reachable | Partial | The engine functions are reachable from the tool, but `notify` cannot name a field/apiary through the provider schema, so a native caller cannot arrive at a meaningful notice. |
| Executed | Partial | The engine functions are real and called from bee settlement; the storage seam is executed but unlinked. |
| Effective | Fail | Notice coverage ignores apiary identity and expires at the year boundary; storage never reaches the spray it claims to price. |
| Observable and recoverable | Partial | Counts only; no per-notice validity, no enabling tools, no removal path. |
| Settled and durable | Fail | No year-boundary arithmetic survives; records are lifetime-capped; no Night pass rotates or expires them. |
| Repeatable and economical | Fail | Storage is a pure cost with a possible penalty; notices are capped at 12 for the whole run. |

## Findings touching this stage

- **SHF-07 (High)** invented apiary coverage; apiary identity never checked (H-36-1).
- **SHF-08 (High)** storage unlinked to inventory and never consumed (H-36-2, unlinked part).
- **SHF-09 (High)** expiry truncated to the current year.
- **SHF-15 (Medium)** notice validity is year-scoped.
- **SHF-14 (Medium)** lifetime caps with no rotation for notices and storage.
- **SHF-19 (Medium)** alerts lack enabling tools, expiry warnings and id dedupe.
- **SHF-10 (High)** strict default makes the bloom-spray mitigation path unreachable.

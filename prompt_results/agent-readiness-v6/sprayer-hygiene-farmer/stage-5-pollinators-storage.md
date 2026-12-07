# Stage 5 — Pollinators and storage

Trace field/apiary notice identity, 30-day validity, storage expiry/efficacy, alerts,
and how notices modify bloom-spray outcomes.

## Tools

- `manage_sprayer action=notify` / `inventory` / `status` (`M/A/E`)
- Engine: `#notifyPollinators`, `#pollinatorNoticeActive`, `#storageEfficacyFactor`,
  `#sprayEfficacyMultiplier`
- Consumers: `src/farmbench/engine/crop-operations.ts:1011-1021`,
  `src/farmbench/engine/bees.ts:1114,1608`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | actions handled in `manage_sprayer` | source-verified |
| Reachable | notify requires an existing hygiene seam and a real field | source-verified |
| Executed | notice appended without apiary validation | source-verified |
| Effective | `pollinatorNoticeActive` suppresses the bloom-without-notice efficacy cut | source-verified |
| Observable | `status.pollinatorNotices`; storage efficacy per product | source-verified |
| Settled/durable | notices/storage persisted; not pruned except by cap | source-verified |
| Repeatable | cap 12 notices / 24 storage; notice id uses list length | source-verified |

## Trace

- **Field check:** `notifyPollinators` validates `fieldId` against `state.fields`
  (`sprayer-hygiene.ts:783-785`).
- **Apiary identity:** **no validation** of `apiaryId` exists in `notifyPollinators`, and
  `pollinatorNoticeActive` filters only on `fieldId` and date (`:867-883`). An unknown
  apiary therefore counts as coverage → **H-36-1**.
- **30-day validity:** `pollinatorNoticeActive` requires `notice.yearIndex === clock.yearIndex`
  and `now - noticeOrdinal <= 30`. Because of the yearIndex equality, a notice filed on day
  350 expires at day 365 rather than lasting 30 days → **M-36-5**.
- **Bloom-spray outcome:** at settlement, `bloomWithoutNotice` multiplies efficacy by 0.9
  (`crop-operations.ts:1016-1021`); bees.ts uses the same helper for hive-risk paths.
- **Storage expiry:** `inventoryPesticide` clamps expiry to day 365 of the current year →
  **M-36-4**.
- **Storage efficacy:** `storageEfficacyFactor` (`:902-928`) weights stored lots by
  quantity; it is applied to every spray of that product irrespective of which inventory
  lot is consumed → **H-36-2**.

## Assessment

**Partially functional.** Apiary identity is unverified and both notice and storage
expiry break at the year boundary; storage efficacy is decoupled from the lot sprayed.

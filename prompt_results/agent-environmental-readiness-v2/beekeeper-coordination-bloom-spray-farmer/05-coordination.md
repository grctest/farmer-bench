# 05 — Coordination

`notifyPollinators` and notices; do they change the outcome, or are they notice-only no-ops?

## What the design says (doc-derived)

- `lat.md/compliance-trade.md` (Sprayer hygiene and changeover): `manage_sprayer` dispatches `register`, `clean`, `rinsate`, `notify`, `inventory`, `status`; `notifyPollinators` is the beekeeper notice action and fails with `NOT_FOUND` carrying `enablingTool: 'manage_sprayer register'` when unattached.
- The authoring note says the persisted notice with real damage suppression is resolved.

## Source trace (source-verified)

- `src/farmbench/engine/sprayer-hygiene.ts#notifyPollinators` (line 843):
  - Requires a hygiene seam (`hygieneFor(state)`); otherwise returns `{ok:false, code:'NOT_FOUND'}`.
  - Validates the field exists (`UNKNOWN_FIELD`), does **not** validate `apiaryId`.
  - Keeps `liveNotices` where `now - noticeDay <= POLLINATOR_NOTICE_VALID_DAYS` (30) and appends `{id: 'POLL-<year>-<day>-<field>-<n>', fieldId, apiaryId, yearIndex, day}`; caps at `MAX_POLLINATOR_NOTICES` (12).
- `#pollinatorNoticeActive` (line 946) checks a notice exists for the field within the 30-day absolute-day window.
- `src/farmbench/tools/registry/sprayer-hygiene.ts` (lines 141–176) maps `manage_sprayer action=notify` to `notifyPollinators`, requiring `fieldId` and reading `apiaryId`/`apiary_id`/`siteId`.
- Consumers of `pollinatorNoticeActive`:
  - `bees.ts:1292` — suppresses `driftHealthLoss` and `beekeeperFallout` in the apiary tick.
  - `bees.ts:1875` — suppresses the 25% `feeDockShare` in pollination-contract settlement.
  - `crop-operations.ts:1098` — suppresses the 10% bloom-without-notice efficacy cut.
  - `registry-work-orders.ts:2473` — echoed as `pollinatorNoticeActive` on the spray response.
- The notice is also echoed on `manage_sprayer notify` as `{id, fieldId, apiaryId}` (cost 0).

## Runtime probe (seed `1`)

- `manage_sprayer action=notify` before any sprayer registration → `NOT_FOUND`; after `register` (free) → `OK` and `pollinatorNoticeActive(field) === true`.
- On a tick with an active bloom insecticide and marked drift exposure:
  - without notice: `health 77 -> 72.906`, standing `50 -> 38`, fallout notice;
  - with notice: `health 77 -> 78`, standing `50 -> 50`, no fallout.
- With the colony's seam on a different field, the notice on the sprayed field does not suppress the fallout (see 04).
- The notice is field-wide for 30 days: one notice covers any number of sprays on that field within the window.

## What works

- The notice is **not** a no-op: it suppresses the acute drift health loss, the beekeeper fallout/standing dock, the contract fee dock, and the bloom-without-notice efficacy cut (real state effects, probed).
- Notices persist in `extendedSystems.sprayerHygiene.notices` and survive the crop-year boundary via the absolute-day window.
- Failure to notify before registering has a clear `enablingTool: 'manage_sprayer register'` hint.

## What is broken or missing for an AI agent

1. **[High] Notice coverage is checked against the colony's seam field, not the sprayed field** (same root cause as 04): `bees.ts:1289` uses `seam?.fieldId ?? sprayFieldId`. A notice on the field the agent actually sprays does not count when the colony is seamed elsewhere.
2. **[Medium] A notice is field-wide for 30 days and does not bind to an order.** One notice authorizes all sprays on that field for 30 days, even unrelated products or times. `bees.ts:1875` (contract settlement) and `crop-operations.ts:1098` also read the field notice rather than the specific spray order. The authoring note already flags "notice protection is field-wide" as a residual caveat.
3. **[Medium] `manage_sprayer notify` has an unrelated prerequisite.** The notice can't be filed until the agent registers a sprayer (`hygieneFor` undefined), and `apiaryId` is never validated — a notice may be filed with an empty or unknown apiary id. Fix: allow notices to be stored without a registered machine (or pre-create the seam), and validate `apiaryId` against a live colony (or accept a `fieldId`-only notice).
4. **[Medium] There is no readout of active notice coverage.** Neither `get_observation` nor `get_apiary_quality` reports `pollinatorNoticeActive` or days remaining. The agent can only discover coverage by booking a spray and reading `pollinatorNoticeActive` in the response.
5. **[Low] `POLL-...` id sequencing.** `nextNoticeSuffix` derives from the last `-` segment of live notice ids; ids with a non-numeric suffix are skipped. Deterministic enough, but a stable id keyed by field+day would be simpler.

## Evidence

- `source-verified`: `sprayer-hygiene.ts#notifyPollinators/#pollinatorNoticeActive`, `registry/sprayer-hygiene.ts` notify handler, all `pollinatorNoticeActive` callers, `bees.ts` coordination blocks, `crop-operations.ts` bloomWithoutNotice.
- `runtime-probed` (seed 1): notify OK after register, notice active, health/standing suppression, effect of seam field.

## Fix (exact)

- `bees.ts:1289` (and `bees.ts:1875` if needed): key coordination on the sprayed field / contract-sprayed field, e.g. `const noticeFieldId = sprayFieldId ?? seam?.fieldId`.
- `sprayer-hygiene.ts#notifyPollinators`: allow creating the `sprayerHygiene` seam when absent (or move notices to a dedicated `pollinatorNotices` state), and validate `apiaryId` (or drop it from the signature if unused).
- Bind a notice to a source order id or at least expose `noticeCoverage` on `get_apiary_quality` / `get_observation` (see 01/07).
- `crop-operations.ts` and `bees.ts` contract settlement: apply the notice to the same spray order that caused the event, not any notice for the field.

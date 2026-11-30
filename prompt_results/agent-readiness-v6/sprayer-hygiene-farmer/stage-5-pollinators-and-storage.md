# Stage 5 — Pollinators and storage

**Verdict:** Partially functional. **Evidence:** source-verified. **Frame:** seed 1 (not probed) · `standard` · default/base (not probed) · 365 days.

## Evidence matrix

| Gate | Source symbol | Result | Evidence |
|---|---|---|---|
| Exposed | `manage_sprayer action=notify/inventory/status`, M/A/E | one entry | source-verified |
| Reachable | `siteId` alias admitted for apiary identity | invented id possible | source-verified |
| Executed | `sprayer-hygiene.ts#notifyPollinators:521`, `#pollinatorNoticeActive:591` | live | source-verified |
| Effective | 30-day coverage ignores apiaryId; storage factor first-record only | two High gaps | source-verified |
| Observable | notices + `sprayerHygieneAlerts` | visible | source-verified |
| Settled | no notice cost; storage free | source-verified |
| Repeatable | notice expiry across years bounded | source-verified |

## Complete trace

`notifyPollinators` validates only `fieldId` and stores any identity; `pollinatorNoticeActive` keys only on field/date, so an invented apiary passed via `siteId` supplies coverage and avoids the bloom-spray debit (`crop-operations.ts:728-730`) and bee-side gates (`bees.ts:997,1503`) — **H-36-1 (High)**. `storageEfficacyFactor:632-640` finds the first matching product and ignores quantity — **H-36-2 (High)**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Partially functional — see the current-status gap in `findings-and-fixes.md`. Current relevant symbols: `src/farmbench/engine/sprayer-hygiene.ts#PESTICIDE_STORAGE_CENTS_PER_L`, `src/farmbench/engine/sprayer-hygiene.ts#STORAGE_EFFICACY_HALF_LIFE_DAYS`, `src/farmbench/engine/application-constraints.ts#sprayDriftDecision`. Historical stage analysis above is retained; no runtime probe was run.

# Stage 4 - Scouting and beneficial release

Question: is sticky-card scouting noisy, does a beneficial release reduce pressure, and does a high count raise an alert?

## Evidence matrix

| Check | Result | Evidence | Class |
| --- | --- | --- | --- |
| Scouting exposed | Yes, `manage_greenhouse action=scout` | `src/farmbench/tools/registry/greenhouse.ts:112-126` | source-verified |
| Scouting is noisy | Yes, seeded `imagery` draw x 40 x (0.5 + pressure) | `src/farmbench/engine/greenhouse-climate.ts:542-550` | source-verified |
| Scouting cooldown | Yes, 3 days | `src/farmbench/engine/greenhouse-climate.ts:535-541` | source-verified |
| Scouting cost | 1,000c, but silently free when cash is short | `src/farmbench/engine/greenhouse-climate.ts:30,551-557` | source-verified |
| Sticky count bounded | Yes, 0-40 | `src/farmbench/engine/greenhouse-climate.ts:29,547-550`; invariant `src/farmbench/engine/state/invariants-extra.ts:1025-1026` | source-verified |
| Release exposed | Yes, `manage_greenhouse action=beneficials` | `src/farmbench/tools/registry/greenhouse.ts:127-213` | source-verified |
| Release is paid and gated | Yes: crop/pest compatibility, seam required, duplicate, cap, cash, lot | `src/farmbench/tools/registry/greenhouse.ts:129-204`; `src/farmbench/engine/beneficials.ts:133-178` | source-verified |
| Release recorded with expiry | Yes, 28-day dated records | `src/farmbench/engine/greenhouse-climate.ts:571-601,41` | source-verified |
| Release reduces disease pressure | Only above 78% RH, 0.15 per release, capped 0.5 | `src/farmbench/engine/greenhouse-climate.ts:219-226` | source-verified |
| Release reduces sticky/pest pressure | No - `stickyCount` is untouched | `src/farmbench/engine/greenhouse-climate.ts:592-600` | source-verified |
| High count raises alert | Yes, `stickyCount >= 20`, with enabling tool | `src/farmbench/engine/greenhouse-climate.ts:33,700-708` | source-verified |

## Per-stage trace

- **Tool / schema:** `manage_greenhouse` actions `scout`, `beneficials`; args `fieldId`, `beneficialId`, optional `lotId`.
- **Registration / availability:** registry (`src/farmbench/tools/registry.ts:134`).
- **Handler:** scout calls `scoutGreenhouse` (`src/farmbench/tools/registry/greenhouse.ts:114`); beneficials validates then calls `releaseBeneficials` and `releaseGreenhouseBeneficials` (`:192-205`).
- **Engine mutation:** `stickyCount`, `lastScoutDay` (`src/farmbench/engine/greenhouse-climate.ts:560-565`); release records (`:592-600`).
- **Scheduler / Night caller:** night pass prunes/expires releases (`src/farmbench/engine/greenhouse-climate.ts:402-403,470-471`).
- **Persisted state / invariants:** `beneficialReleases` must equal record length, capped at `MAX_BENEFICIAL_RELEASES_PER_FIELD` (6) (`src/farmbench/engine/state/invariants-extra.ts:1027-1041`; `src/farmbench/engine/beneficials.ts:63`).
- **Observation / alert:** pest alert with `enablingTool: 'manage_greenhouse action=beneficials'` (`src/farmbench/engine/greenhouse-climate.ts:700-708`); scout-due alert at 7 days (`:709-720`).
- **Ledger / NAV:** scouting debits `utilities` (`:551-557`); release debits `crop_protection` and consumes an optional input lot (`src/farmbench/engine/beneficials.ts:189-202`).
- **Source symbol:** `scoutGreenhouse` (`src/farmbench/engine/greenhouse-climate.ts:527`), `releaseGreenhouseBeneficials` (line 571), `activeGreenhouseBeneficialReleases` (line 498).
- **Evidence class:** source-verified.

## What works

Scouting produces a seeded, bounded count that rises with accumulated degree-hours and never reveals exact hidden pressure. The release tool is one of the better-gated actions in the codebase: it checks field, stand, published beneficial id, crop/pest compatibility, seam, same-day duplicate, capacity, cash and optional lot before posting. Releases are dated and expire from the active count, and a high sticky count raises an alert that names the release tool.

## What is broken or missing

1. **Release does not reduce the pest reading.** `releaseGreenhouseBeneficials` changes only `beneficialReleases`/records; `stickyCount` stays high, so the pest alert keeps firing until the next paid scout (at least 3 days later) recomputes it. There is no visible feedback that a release acted.
2. **Suppression is conditional and narrow.** `greenhouseDiseaseFactor` discounts only when humidity is already above 78% (`src/farmbench/engine/greenhouse-climate.ts:219-226`); below the threshold a release has no effect at all, and it never reduces the base pest quality path except through that one factor.
3. **Scouting fails open.** Like climate energy, `chargeGreenhouseEnergy` skips the 1,000c charge when cash is short (`:316-317`), so a broke agent scouts for free.
4. **Legacy releases never expire.** When `beneficialReleaseRecords` is absent, `activeGreenhouseBeneficialReleases` synthesizes records dated "now" for the stored count (`:503-511`), so an old count is always active and the cap can be permanently consumed.

## Fixes

- After a successful release, decrement `stickyCount` (e.g. by the strongest released efficacy x a bounded fraction) so the alert reflects the action, or stamp `lastReleaseOrdinal` and have `greenhouseAlerts` suppress the pest alert while an active release postdates the last scout.
- Charge scouting through a fails-closed helper (return `INSUFFICIENT_FUNDS`) or post an observable unpaid notice.
- Migrate legacy `beneficialReleases` counts to dated records on load (or treat them as expiring after 28 days) instead of re-dating them each call.

# Verification - auto scraper

## Method

Source-first audit of the current tree. Verified in this session:

- `AUTOMATION_ASSET_PROFILES.auto_scraper` = 4,000,000c / 240,000c / 2 kW / 1 h saved / 0.25 h hands / min 60 head / rule `overnight_work_continuation` (`automation-profiles.ts`).
- `applyAutomationEffect` case `auto_scraper` -> `autoScraping`, which sets `manureKg = max(0, manureKg * 0.6)` and emits a notice (`automation-effects.ts:296-330`).
- No health/welfare/storage mutation in that branch; `manureKg` is not read by the tick for health (`livestock-tick.ts` only accrues and persists it).
- `MANURE_HANDLING_CENTS_PER_HEAD_DAY` is per head (`livestock-constants.ts`).
- Purchase gates, rule binding, Night advisory/power paths, wear/service, power load and observation are shared with the audited automation framework.

## Not verified

- Any runtime execution or economic outcome (no probe).
- Automation asset resale.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

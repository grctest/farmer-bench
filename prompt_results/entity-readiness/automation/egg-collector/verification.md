# Verification - egg collector

## Method

Source-first audit of the current tree. Verified in this session:

- Profile: 3,200,000c / 200,000c / 2 kW / 1.25 h saved / 0.5 h hands / min 200 head / layer only / rule `overnight_work_continuation` (`automation-profiles.ts`).
- `autoEggCollection` (`automation-effects.ts:160-255`): layer scoping, `AUTO-EGG-<year>-<day>` once-per-day guard, cap `head * AUTO_EGG_DOZENS_PER_HEAD (0.08) * 12`, `collectableEggUnits` with broken %, contamination flag, floor-egg/broody resets, catalog-derived `EGG_CENTS_PER_DOZEN`, balanced ledger pair, lot `grade` and `storageQuality` but no `origin`.
- Manual collect lot (`registry-livestock.ts#collectLivestock`) uses `eggLotGrade(herd, state)` and stamps `origin`.
- Shared purchase gates, Night advisory/power, wear/service, load and observation.

## Not verified

- Any runtime execution or economic outcome (no probe).
- Asset resale.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

# Stage 4 — Outbreak (v4)

**Fixed (BIOS-1/BIOS-2).** Natural Night infections can now be reported: `NATURAL_NOTIFIABLE_PATHOGENS`/`isNotifiablePathogen` and swine `asf`/`prrs` classification live in `engine/livestock-reportable.ts`, and `orderStandstill` marks a respiratory outbreak reportable (`tests/unit/tools/v3-crossfile-livestock.test.ts:96-118`). `reportDiseaseFollowup` uses `uniqueNoticeId` (`tools/livestock/registry-livestock-followups.ts:338`), so repeating a same-day report no longer crashes the next tick (`tests/unit/engine/v3-owner-wave-fixes.test.ts:184-206`).

**Still broken (BIOS-7).** Vaccination coverage does not match the drawn pathogen or honour expiry (`engine/livestock-disease.ts:56-66`). Source-verified, runtime not re-probed.

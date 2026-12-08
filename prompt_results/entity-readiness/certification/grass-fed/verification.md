# Verification - grass fed

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, catalog JSON):

- Catalog row: 0 years, 10% premium, 1,200c/acre, 1 record, 20% audit, 6 crop ids.
- Shared pipeline verified in the organic audit (records gate, audit draw, sale resolution by crop coverage and outlet match).

## Not verified

- Whether livestock product sales reach the certification sale resolver with a matching crop id (GF-F01).
- Pasture/grazing record evidence specifics.
- Any runtime outcome or profitability (no probe).

## Enhancement pass

Re-verified against current source only; no runtime probe (seed 42, current ruleset, "standard diversified farm", 365-day horizon not re-run).

- GF-F01 is now settled (was "not verified"): `resolveCertificationSale` receives `cropId: productId` from the livestock sale (`src/farmbench/tools/livestock/registry-livestock-sales.ts:800-808`, `productId` read at `:434`), and `certificationCoversCrop` is a plain `crop_ids.includes(cropId)` (`src/farmbench/engine/certifications.ts:184-191`). The `grass_fed` catalog row covers six crops and no livestock product (`src/farmbench/catalog/data/certifications/certifications.json:76-86`). The premium is unreachable on livestock products and reachable on unrelated crop sales; re-graded Medium -> High.
- Enrolment practice gate: `certificationPracticeReady` requires range housing, forage fields or a forage crop stand for `grass_fed` (`certifications.ts:403-418`). Confirmed.
- Live path: records gate (`certifications.ts:522-553`), seeded audit (`:556-575`), Night audit (`:674-775`) wired at `src/farmbench/engine/finance/lending-night.ts:145-157`, suspension (`:856-878`) and paid reinstatement (`src/farmbench/tools/registry/compliance.ts:1008-1104`). Confirmed.
- Premium math: NEW-01 derived at `certifications.ts:258-263` against the call sites above.
- Catalog numbers in the README (0 years, 10%, 1,200c/acre, 1 record, 20% audit, 6 crops) re-read and unchanged.

Queries used (read/grep only): `certificationCoversCrop`, `resolveCertificationSale(`, `outletCertification`, `certificationExpectedRecords`, `certificationRecordsComplete`, `auditCertificationsNight`, `certificationPracticeReady`; direct reads of `certifications.ts`, `registry-livestock-sales.ts:760-850`, `markets.ts:755-805`, `logistics.ts:1780-1840`, `market-channels.ts:1050-1130`, `markets-tool-sell-spot.ts:330-430`, `certification.ts`, `compliance.ts:1000-1108`, `lending-night.ts:110-160`, `lat.md/compliance-trade.md`.

Evidence-class summary: every material claim in this pass is source-verified; runtime not re-probed. Counts: confirmed 0, corrected 1, invalidated 0, new 1.

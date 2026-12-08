# Verification - transitional organic certification

## Method

Source-first audit of the current tree (`src/farmbench/engine/certifications.ts`, `src/farmbench/catalog/data/certifications/certifications.json`):

- Catalog row `organic_transitional`: 0 transition years, 9% premium, 1,500c/acre, 2 records, 35% audit, 15 crops.
- Engine row `ORGANIC_TRANSITIONAL_DEFINITION` (line 29): same economic terms, `crop_ids: ['*']`.
- `certificationsWithTransitional` merges the engine definition for the organic category.
- Shared record/audit/sale pipeline as verified in the organic audit.

## Not verified

- Any runtime outcome or profitability (no probe).
- Which list (`['*']` or the 15 crops) the live sale path uses was not traced further; the discrepancy itself is the finding.

## Enhancement pass

Re-verified from current source (no runtime probe; no `bun test`, harness, model provider or lat CLI was run). Fixed evidence setup if runtime were mentioned: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days - runtime not re-probed.

What was re-verified:

- Catalog row still 0/9%/1,500c/2 records/35%/15 crops (`src/farmbench/catalog/data/certifications/certifications.json:33-61`).
- Engine row still `crop_ids: ['*']` (`src/farmbench/engine/certifications.ts:29-41`).
- Which list the live path uses: `certificationsWithTransitional` returns the catalog list unchanged when `organic_transitional` exists (`src/farmbench/engine/certifications.ts:164-173`); `definitionsFrom` uses it (`src/farmbench/tools/registry/certification.ts:33-39`) and the sale paths pass the catalog list directly (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:385-386`, `src/farmbench/tools/registry/logistics.ts:1810-1811`, `src/farmbench/tools/registry/markets.ts:787-789`). The catalog is the live authority.
- One-season reachability: `certificationUnreachableThisRun` is false for `transition_years: 0` (`src/farmbench/engine/certifications.ts:176-181`); the 3-year catalog organic row is unreachable in one run, so `organic_transitional` is the only reachable organic id.
- Premium path: `certificationPremiumPct` (`:223-266`) and `resolveCertificationSale` (`:965-1129`); the premium is multiplied into price by the outlets (`src/farmbench/tools/registry/markets-tool-sell-spot.ts:667-673`, `src/farmbench/tools/registry/logistics.ts:1824-1833`).
- Records gate and evidence: `certificationRecordsComplete` (`:522-553`), `recordCertificationPractice` (`:818-853`), `certificationEvidenceCorroborated` (`:462-504`), `log_certification_record` validation (`src/farmbench/tools/registry/certification.ts:278-382`).
- Night audit and suspension: `auditCertificationsNight` (`:674-775`) called from `src/farmbench/engine/finance/lending-night.ts:145-157`; `suspendCertification` (`:856-878`); reinstatement (`:881-941`).
- Audit draw phase dependence: `certificationAuditFires` (`:556-575`), `rngPhaseCoordinate` (`src/farmbench/core/rng.ts:107-120`), `seededAuditSchedule` (`src/farmbench/tools/registry/certification.ts:55-72`).

What could not be verified:

- Any runtime outcome, audit frequency or profitability (no probe).
- Economic viability: source arithmetic (NEW-01) shows the premium is a small fraction of the published rate at normal sale volumes, but only a fixed-seed run can settle the annual P&L.

Search queries used (grep/read only): `resolveCertificationSale(`, `prorat|enrolled acres|saleUnits`, `certificationRecordsComplete|certificationPremiumPct|activeCertifications`, `rngPhaseCoordinate`, plus direct reads of `engine/certifications.ts`, `catalog/data/certifications/certifications.json`, `tools/registry/certification.ts`, `tools/registry/markets-tool-sell-spot.ts`, `tools/registry/logistics.ts`, `tools/registry/markets.ts`, `tools/registry/market-channels.ts`, `tools/registry/markets-specialty.ts`, `tools/livestock/registry-livestock-sales.ts`, `engine/finance/lending-night.ts`, `lat.md/compliance-trade.md`.

Evidence-class summary: all enhancement claims are **source-verified** (file:line above) or arithmetic derived from source with the assumption stated; none is runtime-probed or committed-artifact.

Note: this directory has no `findings-and-fixes.md` (the same two files exist in the pre-enhancement backup), and the brief forbids creating files, so dispositions are recorded here and in `README.md`.

Dispositions:

| Finding | Disposition | Evidence |
|---|---|---|
| CF-01 | Corrected (scope/mechanism; severity stays Low) | `certifications.ts:164-173` shows the catalog wins; engine row is shadow-only |
| NEW-01 premium proration | New (High) | `certifications.ts:258-262, 1007-1011`; outlet callers above |
| NEW-02 audit draw phase | New (Low) | `certifications.ts:556-575, 1065-1074`; `rng.ts:107-120`; `certification.ts:55-72` |

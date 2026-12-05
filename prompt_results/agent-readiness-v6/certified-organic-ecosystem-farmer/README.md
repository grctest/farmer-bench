# Certified-organic + ecosystem-services farmer — source audit (v6)

## Verdict
- **Overall: Partially functional**
- **Technical support: Partially functional** (certification-to-sale and ecosystem enrol→verify→settle loops are source-live; premium proration and evidence self-attestation are High)
- **Economic viability: Not verifiable** — transitional premium is reachable in source arithmetic, but net margin (fees/records labour vs prorated premium + credits) has no fixed-seed persona evidence. Runtime **not** re-probed.

## Audit frame
- Persona: certification/ecosystem farmer — certifies, logs practices, passes audits, sells certified at premium, enrolls ecosystem practices, verifies/settles credits, compatible government programs, tracks clawbacks. No intensive livestock/processing/land expansion.
- Parameters: seed `farmer-bench-09-proposed` (proposed only), single shipped ruleset (`organic` = single ruleset), default opening, 365d horizon.
- Evidence labels as before; runtime-probed = none.
- Lat coverage: existing named files at headings/relevant sections (`compliance-trade`, `enterprise-economics`, `marketing-channels`, `information-programs`, `environmental-systems`, `land-water`, `community-welfare`, `tool-catalog`, `tool-plumbing`, `tool-domains`, `tools`, `finance`, `finance-night`, `scoring`), README/CHANGELOG. Prompt-named agent-readiness/remediation/code-quality/navigation lat files absent (F09-06 Low).
- Dispatcher spine: `TOOL_REGISTRY` → `providerVisibleTools`/`exportToolSchemas` → `availableToolsForState` → `invokeToolCore`.

## Index
01 Orientation · 02 Certification · 03 Records · 04 Certified sale · 05 Ecosystem credits · 06 Programs and filings · 07 Profit — plus findings-and-fixes, verification.

## Top findings
| ID | Sev | Finding | Symbol |
|---|---|---|---|
| F09-01 | Medium (historical) | Full `organic` 3yr transition unreachable in 365d (source arithmetic); `organic_transitional` 0yr/9% is the reachable path — prompt note stale values for pollinator (now 0yr/6%) resolved | catalog `certifications.json`; `certifications.ts#certificationUnreachableThisRun` |
| F09-02 | High | Premium proration divides enrolled **acres** by sale **units** (bu/lb) — premium collapses for real lots and is gameable by splitting sales | `certifications.ts#certificationPremiumPct` |
| F09-03 | High | `file_log_entry` agent entries need no completed work, yet satisfy ecosystem evidence (`filedByAgent` match) — self-attested practice evidence | `operations-log.ts#fileOperationsLog`; `ecosystem-markets.ts#ecosystemEvidenceValid` |
| F09-04 | Medium | Annual `enroll_ecosystem_market` skips duplicate/stacking checks (season tool has them) and enrolls practice-ineligible records as `pendingEvidence` | `advanced-systems.ts#enrollEcosystemTool` vs `programs.ts#enroll_ecosystem_market_season` |
| F09-05 | Medium | Auto-logged completed work (`filedByAgent:false`) fails ecosystem evidence, which demands agent-filed entries — inconsistent with records coverage | `ecosystem-markets.ts#ecosystemEvidenceValid`; `operations-log.ts#recordCompletedWorkOrder` |
| F09-06 | Low | `allocateExtendedPrograms` has no live caller (public export only); prompt lat-map files absent | `programs.ts#allocateExtendedPrograms` |
| F09-07 | Low | Ecosystem record ids length-derived; caller-supplied `recordId` duplicates not checked in either enrol tool | `advanced-systems.ts`/`programs.ts` enrol handlers |

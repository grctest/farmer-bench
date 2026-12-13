# Verification - local CSA

## Method

Source-first audit of the current tree per the prompt contract:

1. Read the relevant non-test `lat.md/` sections (`compliance-trade.md` certifications and finance authority, `information-programs.md`, `marketing-channels.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`).
2. Traced `TOOL_REGISTRY` -> `certificationToolEntries` (`src/farmbench/tools/registry.ts:173`) -> `availableToolsForState` (`:955-979`) -> dispatch validation/aliasing -> handler -> engine -> Night -> observation -> scoring -> invariants.
3. Read exact source: `src/farmbench/engine/certifications.ts` (whole), `src/farmbench/tools/registry/certification.ts`, `src/farmbench/tools/registry/market-channels.ts:465-580,1010-1380`, `src/farmbench/tools/registry/logistics.ts:280-330,390-570`, `src/farmbench/tools/registry/quotes.ts:320-340`, `src/farmbench/tools/registry/compliance.ts:990-1185`, `src/farmbench/engine/finance/lending-night.ts:120-160`, `src/farmbench/engine/observe-views.ts:840-880,1160-1300`, `src/farmbench/engine/observe-alerts.ts:670-720`, `src/farmbench/engine/scoring.ts:880-1030,1090-1145,1410-1445`, `src/farmbench/engine/state/invariants-extra.ts:875-940`, `src/farmbench/engine/state/compliance-state.ts:19-53`, `src/farmbench/engine/state/field-state.ts:430-445`, `src/farmbench/catalog/data/certifications/certifications.json:89-110`, `src/farmbench/catalog/data/markets/markets.json` (whole channel list), `src/farmbench/catalog/schemas.ts:449-481`.

## Persona / evidence parameters

| Parameter | Value |
|---|---|
| Seed | 42 (recorded; not executed) |
| Ruleset | `realism_v1` (`src/farmbench/runner/run-provenance.ts:67`) |
| Opening scenario | `standard` (`src/farmbench/runner/difficulty.ts:44`) |
| Horizon | 365 days |
| Runtime probe | **not re-probed** |

## Evidence classes

All material claims are **source-verified**. No runtime-probed, committed-artifact or historical claim establishes current status.

## Query log (read/grep only)

`local_csa`, `requires_certification`, `outletCertification`, `outletRequiresCertification`, `certificationOutletMatches`, `certificationPremiumPct`, `resolveCertificationSale`, `certificationRecordsComplete`, `certificationEvidenceCorroborated`, `fieldHistory`, `expiresAt`, `certificationNavCents`, `sell_direct`, `premiumChannelEligible`, `postSpecialtySettlement`, `reinstate_certification`.

## Not verified

- Runtime sale behaviour, profitability, or a fixed-seed replay.
- Whether the food-hub capacity and labour (2,500 units/day, 0.25 min/unit) make the 12% premium worth the 800-cent/acre fee - needs a run.

## Counts

Critical 0, High 0, Medium 2, Low 4. Overall **Partially functional**; economics **not established**.

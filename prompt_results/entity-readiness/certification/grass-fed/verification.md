# Verification - grass fed

## Method

Source-first audit of the current tree, following the prompt contract:

1. Read the non-test `lat.md/` documents (certification and program sections of `compliance-trade.md`, `information-programs.md`, `marketing-channels.md`, `events-markets.md`, `finance-night.md`, `scoring.md`, `tool-catalog.md`, `tool-domains.md`), plus `README.md`/`CHANGELOG.md` as time allowed, and this project's `AGENTS.md`.
2. Traced `TOOL_REGISTRY` -> `certificationToolEntries` (`src/farmbench/tools/registry.ts:173`) -> `availableToolsForState` (`:955-979`) -> `validateToolArgs`/`normalizeToolArgKeys` -> handler -> engine mutation -> Night -> observation -> scoring -> invariants.
3. Read the exact source for every claim: `src/farmbench/engine/certifications.ts` (whole file), `src/farmbench/tools/registry/certification.ts`, `src/farmbench/tools/registry/compliance.ts:990-1185`, `src/farmbench/engine/finance/lending-night.ts:120-160`, `src/farmbench/engine/observe-views.ts:840-880,1160-1300`, `src/farmbench/engine/observe-alerts.ts:670-720,950-1000`, `src/farmbench/engine/scoring.ts:880-1030,1090-1145,1410-1445`, `src/farmbench/engine/state/invariants-extra.ts:875-940`, `src/farmbench/engine/state/compliance-state.ts:19-53`, `src/farmbench/engine/state/field-state.ts:115-170,430-445`, the sale callers (`market-channels.ts`, `markets.ts`, `markets-tool-sell-spot.ts`, `logistics.ts`, `registry-livestock-sales.ts`) at the cited lines, `src/farmbench/catalog/data/certifications/certifications.json`, `src/farmbench/catalog/data/markets/markets.json:151-185`, and `src/farmbench/catalog/schemas.ts:449-481`.

## Persona / evidence parameters

| Parameter | Value |
|---|---|
| Seed | 42 (recorded; not executed) |
| Ruleset | `realism_v1` (`src/farmbench/runner/run-provenance.ts:67`) |
| Opening scenario | `standard` difficulty (`src/farmbench/runner/difficulty.ts:44`) |
| Horizon | 365 days, four-phase clock |
| Runtime probe | **not re-probed** (no operator authorization; rules forbid running the app) |

## Evidence classes

Every material claim in the stage documents is labelled **source-verified**. No **runtime-probed** claim exists. No **committed-artifact** or **historical** claim is used to establish current status.

## Query log (read/grep only)

`grass_fed`, `certificationCoversCrop`, `certificationPremiumPct`, `resolveCertificationationSale` callers, `certificationRecordsComplete`, `certificationEvidenceCorroborated`, `fieldHistory`, `FieldHistoryEntry`, `auditCertificationsNight`, `certificationDefinitions`, `requires_certification`, `expiresAt`, `certificationNavCents`, `apply_certification`, `log_certification_record`, `reinstate_certification`, `speciesForLivestockProduct`, `marketCrop`.

## Not verified

- Any runtime outcome (sale success, dispatcher path), profitability, or a fixed-seed 365-day replay.
- Whether a real agent can satisfy the record duty inside one season without friction - source says yes through a completed work order or herd procedure, but this is not probed.

## Counts

Critical 0, High 1, Medium 3, Low 4. Overall verdict: **Partially functional**; economics **not established**.

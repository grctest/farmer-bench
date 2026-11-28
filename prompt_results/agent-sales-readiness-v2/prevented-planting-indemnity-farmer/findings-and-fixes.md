# Findings and fixes — prevented-planting indemnity farmer

Severity: Critical (core-loop blocker, state corruption, harness crash, money mint); High (advertised capability dead, materially misleading, economically exploitable, major compliance gap); Medium (partial mechanic, hidden state, material agent friction); Low (localized schema/document/helper drift).

All active findings below are **source-verified** against current `src/` (re-audit 2026-11-28). No runtime probe, test suite or live model run was executed; persona economics are not established.

## INS-01 — High — APH history helper is dead; guarantee basis is a catalog constant

**Finding (source-verified).** `src/farmbench/engine/insurance-engine.ts#aphYieldFromHistory` (lines 261–299) implements the documented 4-year minimum, 10-year cap and replacement-yield backfill, but a repository-wide search finds **no caller** — the only match is the definition at line 261. Policy APH is written once at enrollment from `RMA_CROP_PROFILES[crop].aphBuPerAcre` (`src/farmbench/tools/registry/insurance.ts:218`), and the guarantee is recomputed from that stored scalar (`insurance-engine.ts#insuranceGuaranteeCentsPerAcre`, lines 219–225). The design intent in `lat.md/enterprise-economics.md` and `lat.md/information-programs.md` is therefore not implemented in the live loop. Authority is still safe because the caller's `aph` key is ignored (`registry/insurance.ts:187–192`), so this is a dead advertised capability, not a mint.

**Fix.** Persist `yieldHistory` on `InsurancePolicy`; append completed-year yields at the year boundary; call `aphYieldFromHistory` in the live renewal/enrollment path with `{ minimumYears: 4, maximumYears: 10, replacementYield: profile.aphBuPerAcre }`; keep caller `aph` in `ignoredArgs`.

**Regression scenarios.** Positive: four years 180/190/200/210 → APH 195 and a matching guarantee regardless of caller `aph`. Negative: empty history → catalog backfill; caller `aph: 99999` still ignored.

## INS-02 — Medium — status cannot disclose the guarantee basis

**Finding (source-verified).** `src/farmbench/tools/registry/observe.ts#observeToolEntries` (`get_insurance_status`, line 1134) returns full policy objects and `rmaDeadlines` (lines 1195–1209), but there is no `aphHistory`, `aphSource`, published subsidy row id or coverage ladder. An agent cannot tell whether the guarantee came from four years of history or a catalog constant, weakening the orientation gate in stage 1.

**Fix.** Add a `coverageBasis` projection to `get_insurance_status` with `aphSource`, `aphHistory`, `coverageLadder: [65,75,80,85]`, `subsidyPct`, `subsidySource`, and `premiumRateSource`.

**Regression scenarios.** Positive: status of an insured corn policy reports `aphSource: 'rma_profile'`, four coverage levels and the 0.48 subsidy. Negative: a run with no policies returns empty basis arrays and `policyCount: 0` without throwing.

## INS-03 — Low — dedupe marker stored in the money map

**Finding (source-verified).** `src/farmbench/tools/registry/insurance.ts:566–572` writes `programsState.funds[claimKey] = 1` while `get_insurance_status` (`observe.ts:1161–1164`) reads claim counts from the same `funds` map with `noncrop_claims_*` keys. The map is polymorphic between balances and boolean markers. No current bug is proven, but the shape invites a future funds sweep to treat a claim marker as cents.

**Fix.** Introduce `programsState.claimMarkers: string[]` (or `insurance.claimedEvents`), key it with `preventedPlantingClaimKey`, and update the `ALREADY_FILED` branch (`registry/insurance.ts:542`) to read the new set. Leave `funds` numeric-only.

**Regression scenarios.** Positive: two filing attempts produce one marker and one scheduled item. Negative: a non-crop premium sweep over `funds` ignores claim markers entirely.

## Verified working (no finding; source-verified)
- Enrollment ignores caller economics and publishes catalog APH/premium (`registry/insurance.ts:187–229`).
- Premium split uses `insuranceSubsidyCents` with live Night callers (`engine/finance/insurance-night.ts:72`, `engine/finance/obligations-night.ts:154`).
- Event, acreage-report and acre-cap gates precede any scheduled write (`registry/insurance.ts:479–521`).
- Day-independent claim key blocks multi-day double filing (`insurance-engine.ts:339–345`).
- Night settlement posts once, removes the item and keeps the marker (`insurance-engine.ts:348–404`, `engine/finance/lending-night.ts:112`).

## Now-fixed / resolved since prior audit
None of the three prior INS findings was resolved in current source. The five "verified working" claims were re-checked and remain true; no stale defect was silently carried forward as fixed.

## Evidence limits
All findings are source-verified. No runtime probe, model run, test suite or full check chain was executed. Economic viability for this persona is **not established**. The published reference (`README.md:3`, `docs/reference/scripted-year-baseline.json`) is unprofitable on seeds 1–3 and is committed-artifact evidence only.

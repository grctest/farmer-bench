# Findings and fixes — risk-first / insurance-and-survival farmer (v4)

Severity-ranked, with exact file/symbol-level fixes. Every v3 `still-open`/`partial`/`NEW` finding was re-opened against current source; no runtime probe result is claimed in v4 ("source-verified, runtime not re-probed" throughout). v3 IDs are retained. **Status is v4 status.**

Severity: **Critical** = arbitrary money mint or total blocker; **High** = loop cannot be trusted through the public surface; **Medium** = discovery/observability/dead-helper gap; **Low** = hygiene or calibration context. Status: **FIXED** = verified closed by applied post-v3 work; **still-open** = re-confirmed present (with partial where a sub-item improved); **NEW**/**REGRESSED** = first raised or re-broken in v4 (none here).

---

## RF-7 — High — still-open — Driver is status-only; no risk persona

**Current evidence.** `risk_first_insurance` is a `LifecycleDriverId` with a band (`src/farmbench/runner/lifecycle-drivers.ts:59,152,330`), but its scheduled branch is still `runPhaseLoop(..., [{ name: 'get_insurance_status', args: {} }], ...)` (`:652-660`). `PERSONA_IDS` (`src/farmbench/runner/personas.ts:23-33`) has no risk persona and `scripted.ts` has no claim/incident calls. Source-verified, runtime not re-probed.

**Exact fix.** Replace the branch with a script that enrolls crop + asset-linked non-crop cover, files an acreage report, files a timely loss, claims prevented planting, contains one incident, claims feed disaster aid and completes an upkeep item; publish a fixed-seed band and add a matching persona with `require-code-mention` specs.

## RF-18 — Medium — still-open — Risk tools absent from generated fallback schemas

**Current evidence.** `COMMON_TOOL_ARG_KEYS` now includes `filedDocuments` (`:212`) plus newly landed wage/owner-hour keys (`wageCentsPerHour` `:250`, `ownerHours` `:252`) and `dry_run` (`:259`), but it **still has no `itemId` or `filedAcres`**, and `input-schema-fallbacks.json` has no `complete_upkeep`/`file_acreage_report` entries. A schema-driven provider cannot express `complete_upkeep { itemId }` or `file_acreage_report { filedAcres }` even though the handlers work and `filedAcres` is a PP/disaster prerequisite. Source-verified, runtime not re-probed.

**Exact fix.** Add `complete_upkeep: [..., 'itemId', 'item_id']` and `file_acreage_report: [..., 'crop', 'filedAcres', 'filed_acres']` to the fallback JSON (regenerate via the schema migration script) and keep `COMMON_TOOL_ARG_KEYS` in sync.

## RF-19 — Medium — still-open — Non-crop policy not bound to an insured asset

**Current evidence.** `enroll_non_crop_policy` still accepts an arbitrary `policyId` (`src/farmbench/tools/registry/insurance.ts:113-114`) without checking it against a real machine/equipment/structure id, while `insuredAssetValueCents` matches only real assets (`src/farmbench/engine/non-crop-insurance.ts:~387-408`). Such a policy is enrollable but can never produce `NO_LOSS_RECORD`-clearing evidence. The description does not state the asset link; `claim_non_crop_loss` fallback keys still omit `incidentId`. `filedDocuments` is now in the common keys (partial). Source-verified, runtime not re-probed.

**Exact fix.** Validate/document the asset link at enrollment; add `incidentId`/`filedDocuments` to the relevant fallback entries; document that evidence is required before claiming.

## RF-9 — Medium — still-open (partial) — Grant prerequisites discoverable in text, not in rejection data

**Current evidence — improved.** The `apply_grant` description now states "Disaster programs require a filed acreage report (`file_acreage_report`) and active crop insurance (`enroll_insurance`); missing prerequisites return `DISASTER_PREREQUISITE_MISSING`" (`src/farmbench/tools/registry/programs.ts:220`). **Still open:** no `enablingTool` hint is attached to the `DISASTER_PREREQUISITE_MISSING` result, and `filedDocuments` was only recently added to fallback keys (RF-18). Source-verified, runtime not re-probed.

**Exact fix.** Attach `enablingTool: 'file_acreage_report'` / `'enroll_insurance'` to the rejection data based on which prerequisite is missing; keep the description.

## RF-13 — Medium — still-open — Two divergent disaster-aid paths

**Current evidence.** Both paths remain: `apply_grant` uses `evaluateExtendedProgram` (acreage report + insurance, no event; `src/farmbench/tools/registry/programs.ts:254`) and `claim_disaster_aid` uses `evaluateDisasterAid` (active eligible event + documents, no insurance/acreage report; `src/farmbench/tools/registry/disaster-aid.ts:74-76`). Both draw on the same `feed_disaster`/`grazing_disaster` pool keys. The earlier loss-day linkage fix in `evaluateDisasterAid` is retained. Source-verified, runtime not re-probed.

**Exact fix.** Unify both tools behind one eligibility policy and one pool with per-event/per-field dedupe.

## RF-20 — Medium — still-open (partial) — Small profit still not demonstrated on seed 1

**Current evidence.** `docs/reference/scripted-year-baseline.json:16-44` — seed 1 `profitable: false` (−478,835¢), seeds 2–3 `profitable: true` (+945,707 / +1,469,650¢). `PUBLISHED_PROFITABILITY_FLOOR_CENTS = 1` (`scripts/check-reference-year.ts:13`) only sets the published-flag threshold; `:40-55` fails closed when a published flag disagrees with recomputed profit in either direction, so an honestly flagged unprofitable seed 1 is allowed. `lat.md/validity-evidence.md` records seed 1 unprofitable and seeds 2–3 profitable with bidirectional flag checks. Source/artifact-verified, runtime not re-probed.

**Caveat.** Downgraded from FIXED: there is still no risk-first persona band and seed 1 is unprofitable (2/3 profitable overall). **Fix:** calibrate fixed costs/yields and publish a risk-first season band (tracked with RF-7).

## Critical / High / assurance — all FIXED and re-confirmed

- **RF-17** (Critical): `resolveNonCropLoss` evidence-derived with hint clamp (`src/farmbench/engine/non-crop-insurance.ts:482-509`); `coinsurancePayoutCents`/`claimPayoutCents` cap recovery (`:35-57,118-141`); handler reports `lossSource`/`ignoredArgs` (`registry/insurance.ts:697-838`).
- **RF-1** (Critical): denial-bound appeal with caller amounts in `ignoredArgs` (`registry/insurance.ts:362-485`).
- **RF-2** (Critical): PP requires policy + eligible event + filed acreage report (`:246-356`).
- **RF-3** (Critical): RMA-derived terms, sales-closing enforcement, caller overrides ignored (`:57-142`).
- **RF-4** (High): `requiredCents = sumInsured × 80%` + coinsurance cap.
- **RF-5** (High): `rmaClaimTimeliness`/Dec-10 wired (`insurance-engine.ts:576`; `observe.ts:946-968`).
- **RF-6** (High): `complete_upkeep` posts real cost (`registry/finance.ts:783-851`).
- **RF-11** (High): `DOMAIN_REJECTION_CODES` → `rejected` (`src/farmbench/tools/tool-codes.ts:416-454`).
- **RF-12** (Medium): `insolvencyRecovery` at `src/farmbench/engine/scoring.ts:759`.
- **RF-8/RF-10/RF-14/RF-15/RF-16**: risk levers, nightly notice hygiene, `RATES_PENDING`, `coverageVoidForFilings`, reflection reads — all present in current source.

---

## v3 findings: now closed / downgraded

- **RF-20 is NOT closed** — downgraded to still-open (partial): seed 1 unprofitable, only 2/3 profitable, and no risk-first band. `PUBLISHED_PROFITABILITY_FLOOR_CENTS` still exists but only sets the published-flag threshold; bidirectional flag checks verify honesty, not profitability.
- Partial improvement: **RF-9** (prerequisites now in the tool description), **RF-18/RF-19** (`filedDocuments` added to common keys; `itemId`/`filedAcres` still absent).
- No other v3 `still-open` risk finding was closed; RF-7/RF-13 remain open as above.

## Recommended fix order

1. RF-18/RF-19 — regenerate schemas and bind non-crop policies to assets so a provider can drive the now-correct handlers.
2. RF-9/RF-13 — enabling hints and one disaster policy/pool.
3. RF-7 — a real risk-first driver/persona so the loop is regression-tested.
4. Preserve all FIXED money guards with their regressions; do not reintroduce caller-trusted claim amounts.

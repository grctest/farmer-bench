# Organic (`organic`) - entity readiness audit

- **Prompt:** `prompts/plan-prompt/certification-01-organic.md`
- **Target entity:** the `organic` certification row (USDA Organic) in `src/farmbench/catalog/data/certifications/certifications.json:4-32` - three-year transition, 18% premium, 3,000c/acre, 1 annual record, 25% audit.
- **Audit date:** 2026-12-18, against the working tree as read; no test, check chain, dispatcher probe or live model provider was run.
- **Evidence basis:** source-first. Every material claim is labelled `source-verified` or `committed-artifact`; nothing in this pack is `runtime-probed`. Prior audit reports were consulted only for preserved finding ids after the source findings were formed.

## Fixed scenario used for reasoning

| Knob | Value | Source |
|---|---|---|
| Seed | `1` (fixed-mode fallback; no seeded draw was executed) | `src/farmbench/settings.ts#resolveSeed` |
| Ruleset | `realism_v1` (the sole ruleset) | `src/farmbench/engine/run-config.ts#resolveRunConfig` |
| Difficulty | `standard` (default tier: 10M cents starting capital) | `src/farmbench/runner/difficulty.ts#DIFFICULTY_TIER_CONFIGS` |
| Opening scenario | `standard` (canonical) | `src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID` |
| Horizon | 365 days = 1,460 ticks, `yearIndex` 0, days 1-365 | `src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `src/farmbench/season/manager.ts#SEASON_HORIZON_DAYS` |
| Opening farm | one 40-acre leased field (`F-001`), cash 10,000,000c, operating line 5,000,000c, base acres corn 20 / soybean 16 / winter_wheat 4 | `src/farmbench/engine/scenario.ts#buildStartingState` |

All economic figures in this pack are source-derived arithmetic on that scenario, not measured run results.

## Overall verdict

**Partially functional.**

- **Technical support: partial.** The `organic` row is a real catalog entity, is exposed by `get_certifications`, can be enrolled (after an explicit `confirm:true`), accepts corroborated dated records, is honestly flagged `unreachableThisRun`, and its transition clock is derived from `certifiedAt`. But *this* certification's end-to-end loop cannot close inside 365 days: `certificationRecordsComplete` requires `certified` status, the 18% premium is paid only to certified applications, and the seeded audits examine only certified applications. Applying on day 1 puts certification on year 3 day 1 (ordinal 1096), after the last run day. The premium/audit/suspension half of the loop is therefore not exercisable for `organic` in the audited horizon; only enrolment, record filing and readouts are.
- **Economic result: negative in a 365-day run (carryover-only, and the default season has no carryover).** On the standard opening the default enrolment is 40 acres x 3,000c = 120,000c of fee, with zero in-run premium and zero certification NAV while `applying`, i.e. a source-derived -120,000c NAV delta. The 18% premium can only pay in a single run longer than 1,095 days (the engine supports multi-year horizons, the season default is 365), or from carried-over state, which the season harness does not provide between attempts. The reachable organic-category substitute is `organic_transitional` (0-year transition, 9% premium, 1,500c/acre, 2 records), a different id and not the audited entity.

## Stage index

| # | Document | Stage verdict |
|---|---|---|
| 1 | `stage-01-identity-catalog.md` | Pass with notes - terms exact, exposed, reachability honest |
| 2 | `stage-02-enrolment-eligibility.md` | Pass with defects - gate and fee work; acre basis and dedupe weak |
| 3 | `stage-03-record-practice-duties.md` | Partial - records corroborated, but duplicates count and reinstatement drops them |
| 4 | `stage-04-sale-resolution.md` | Not exercisable in-year - premium paths exist but organic cannot be certified in 365 days |
| 5 | `stage-05-live-vs-advisory.md` | Pass for liveness, not reachable for organic - audit/suspension are live, not notice-only |
| 6 | `stage-06-observation-alerts.md` | Partial - generic readouts only, no organic card or transition deadline |
| 7 | `stage-07-failure-modes.md` | Partial - rejections are specific and non-destructive; some recovery gaps |
| 8 | `stage-08-profit-invariants.md` | Not verifiable for profit; source-derived economics negative in-year |

Supporting documents: `findings-and-fixes.md` (ranked findings, exact fixes, positive/negative regression scenarios) and `verification.md` (what was and was not checked, and how to reproduce).

## Finding summary

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 3 | CER-02, CER-10, CER-11 |
| Medium | 13 | CER-07, CER-24, CER-25, CER-26, CER-27, CER-28, CER-29, CER-30, CER-31, CER-32, CER-33, CER-34, CER-35 |
| Low | 9 | CER-03, CER-36, CER-37, CER-38, CER-39, CER-40, CER-41, CER-42, CER-43 |

No finding is Critical: nothing in the `organic` path corrupts state, crashes the harness or mints cash inside the 365-day horizon. The three High findings are shared certification machinery that becomes economically exploitable once a certification is certified (the multi-year organic continuation or a zero-transition sibling), plus one seed disclosure on a certification tool.

## Most important findings

1. **CER-10 (High)** - the public `compile_audit_packet` tool returns the run seed (`seed: inspectionSeed`) in its result data, disclosing the seed that drives every seeded draw in the run.
2. **CER-11 (High)** - `reinstateCertification` rebuilds the application without `records`, so the paid recovery action silently destroys the dated evidence while keeping `recordCount`; the restored claim then fails the next audit despite the tool reporting success.
3. **CER-02 (High)** - the premium is prorated per sale (`premium_pct * min(1, enrolled acres / sale units)`) with no annual accounting, and several sale paths omit `saleUnits` entirely, so splitting a sale into chunks no larger than the enrolled acres (or using a no-units outlet) pays the full premium on unlimited volume; the applied cents and proration basis are not returned by most paths.

## Deliverables

| File | Contents |
|---|---|
| `README.md` | This index, fixed scenario, verdicts and finding summary |
| `stage-01-identity-catalog.md` | Identity, catalog terms, tool exposure, 365-day reachability |
| `stage-02-enrolment-eligibility.md` | `apply_certification` gate, fee posting, duplicate and acre checks |
| `stage-03-record-practice-duties.md` | `log_certification_record`, corroboration, `certificationRecordsComplete` |
| `stage-04-sale-resolution.md` | `resolveCertificationSale`, premium coverage, outlets, forgery resistance |
| `stage-05-live-vs-advisory.md` | Practice/audit/suspension/records liveness, Night and packet callers |
| `stage-06-observation-alerts.md` | `get_certifications`, `buildObservation`, deadlines, alerts, status tools |
| `stage-07-failure-modes.md` | Ineligibility, duplicates, lapsed records, forged premium, recovery |
| `stage-08-profit-invariants.md` | Fee/premium reconciliation, NAV, invariants, repeatability |
| `findings-and-fixes.md` | Every finding with severity, fix and regression scenarios |
| `verification.md` | Sources read, checks made, checks deliberately not run, evidence classes |

## Evidence classes

| Label | Meaning in this pack |
|---|---|
| `source-verified` | Read directly in the current source at the cited symbol; behaviour follows from the code shown. |
| `committed-artifact` | A checked-in artifact (catalog JSON, scripted driver, design doc) - dated evidence, not proof that today's runtime behaves identically. |
| `runtime-probed` | An executed engine/dispatcher probe. **None in this pack** - no probe was authorised. |
| `historical` | A prior report's claim, preserved only as a finding id or lead; never used to establish current status. |

Source-derived arithmetic can prove an impossibility (for example that a three-year transition cannot complete by day 365 of year 0); it cannot prove that a dispatcher path succeeds. Where this pack says a path "works", it means the source implements it, not that it was executed.

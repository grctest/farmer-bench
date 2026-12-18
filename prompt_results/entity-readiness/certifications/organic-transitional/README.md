# Transitional organic (`organic_transitional`) — entity readiness audit

- Prompt: `prompts/plan-prompt/certification-02-organic-transitional.md`
- Audit date: 2026-12-18
- Entity: `organic_transitional` (Transitional Organic), the engine-only reachable organic entry point
- Evidence basis: **source-first**. No runtime probe, no test run, no check chain, no model provider.
  Nothing in this report is **runtime-probed**.

## Fixed reasoning context

No probe was authorized, so seeded outcomes were not evaluated. All arithmetic below is
seed-independent and stated against this fixed context:

| Knob | Value |
|---|---|
| Seed (recorded for any future authorized probe) | `organic-transitional-audit-2026` |
| Ruleset | `realism_v1` (the sole ruleset; `src/farmbench/engine/run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` canonical opening (`src/farmbench/engine/state/opening-scenarios.ts#CANONICAL_OPENING_ID`) |
| Horizon | 365 days / 1,460 ticks (`src/farmbench/core/calendar.ts#DAYS_PER_CROP_YEAR`, `#TICKS_PER_CROP_YEAR`) |
| Spatial / livestock defaults | 1 m cells, zones and grid enabled; livestock detail `individual` |

## Verdict

- **Overall: Partially functional.**
- **Technical support: Partially functional.** The lifecycle is real at source
  (`apply_certification` → `log_certification_record` → Night/sale seeded audit →
  `suspendCertification` → `reinstate_certification` → `resolveCertificationSale`), and the
  catalog terms match the prompt exactly. But the premium is not bound to enrolled acres across
  sales, several settlement outlets never resolve it, skipped-audit markers poison unrelated
  program stacking, and duplicate records satisfy the annual record duty.
- **Economic viability: Not established; source arithmetic shows an exploitable premium.**
  A single sale cannot recover the 1,500¢/acre fee, but repeated/chunked sales (or a tiny
  enrollment) pay the full 9% on unlimited volume. No fixed-seed 365-day run was executed, so
  neither farm-level profitability nor a second-season durability is claimed.

## Stage index

| # | Section-3 stage | Document | Verdict |
|---|---|---|---|
| 1 | Identity and catalog | `stage-01-identity-catalog.md` | Fully functional |
| 2 | Enrolment and eligibility | `stage-02-enrolment-eligibility.md` | Partially functional |
| 3 | Record and practice duties | `stage-03-record-practice-duties.md` | Partially functional |
| 4 | Sale or payment resolution | `stage-04-sale-resolution.md` | Partially functional |
| 5 | Live path versus advisory | `stage-05-live-vs-advisory.md` | Fully functional at the four named symbols; one Medium inspection-packet inconsistency |
| 6 | Observation and alerts | `stage-06-observation-alerts.md` | Partially functional |
| 7 | Failure modes and recovery | `stage-07-failure-modes.md` | Partially functional |
| 8 | Profit, invariants and repeatability | `stage-08-profit-invariants.md` | Not verifiable at runtime; economics source-derived and exploitable |

## Finding counts

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | — |
| High | 4 | CER-10, CER-11, CER-12, CER-13 |
| Medium | 9 | CER-02, CER-14, CER-15, CER-16, CER-17, CER-18, CER-19, CER-20, CER-23 |
| Low | 10 | CER-03, CER-07, CER-08, CER-21, CER-22, CER-24, CER-25, CER-26, CER-27, CER-28 |

Full findings with exact fixes and positive/negative regression scenarios:
`findings-and-fixes.md`. What was and was not checked: `verification.md`.

Resolved ids from earlier reports (CER-01, CER-04, CER-05, CER-06, CER-09) are not re-reported;
see `findings-and-fixes.md` for the short resolution note.

## Evidence classes used

- **source-verified** — read from current source in this pass.
- **committed-artifact** — a checked-in artifact (catalog JSON, `docs/reference/tools/*.json`).
- **runtime-probed** — none in this report.
- **historical** — an id or claim carried from an earlier report; never used to establish current status.

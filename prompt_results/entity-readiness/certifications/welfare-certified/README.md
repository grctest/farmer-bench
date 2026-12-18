# Welfare certified (`welfare_certified`) - entity readiness audit

- Prompt: `prompts/plan-prompt/certification-03-welfare-certified.md`
- Entity: `welfare_certified` - Animal Welfare Certified, an animal-welfare
  certification for livestock products (8% premium, 1,500 cents/acre, 1 annual
  record, 20% audit probability, `transition_years: 0`).
- Audit date frame: source tree as checked out at this audit (2026-12-18).
- Evidence basis: **source-first**. No test suite, check chain, live model
  provider or dispatcher probe was run. Nothing in this report is
  **runtime-probed**.

## Verdict

- **Overall: Partially functional.**
- **Technical support: partially functional.** `welfare_certified` is a real,
  catalog-backed, state-gated, sale-affecting status. Records are corroborated,
  the seeded Night audit is live and suspends/fines, and the premium settles at
  the main livestock-product and processor outlets. It is not fully functional:
  the premium is not re-gated on welfare after enrolment, `reinstate_certification`
  destroys dated records, a tiny enrolled acreage can crash the dispatcher as a
  harness error, several live-head outlets never pay the premium, and the
  observation slice publishes wrong certification fields.
- **Economic result: not established.** No fixed-seed run was authorized, so no
  measured profit exists. Source arithmetic at the canonical opening (40 acres,
  60 layers, 100,000,000 cents cash) puts the 8% premium ceiling on the opening
  flock's egg output at roughly 39,700 cents against a 60,000-cent fee, i.e. the
  certification is not self-financing from the opening flock at full-acre
  enrolment; it becomes strongly positive at the 1-acre fee floor or after the
  flock is expanded. The fee is also capitalized into holding-basis NAV while
  certified, and double-counted as a negative NAV bucket while suspended. See
  `stage-08-profit-invariants.md`.

## Framing (fixed and recorded)

| Item | Choice | Basis |
|---|---|---|
| Seed | `1` (documented fixed-mode fallback) | source-verified (`settings.ts#resolveSeed`) |
| Ruleset | `realism_v1` (the only ruleset) | source-verified (`run-config.ts#resolveRunConfig`) |
| Opening scenario | `standard` canonical opening | source-verified (`state-model.md#Opening scenarios`, `scenario.ts#buildStartingState`) |
| Opening state | 40-acre starting lease, field `F-001` (40 ac), 60 layers `H-001`, 10,000,000 cents cash, 5,000,000-cent operating line | source-verified |
| Horizon | 365 days = 1,460 ticks, 4 phases/day | source-verified (`core/calendar.ts`, `clock.ts#initialClock`) |
| Starting clock | year 0, day 1, morning | source-verified |

Because no dispatcher run was made, the seed only fixes which seeded draws a
future probe would replay; no seed-dependent outcome is claimed here.

## Evidence classes

- **source-verified** - read directly in current `src/` and reasoned from it.
- **committed-artifact** - catalog JSON, tests, docs or changelog in the repo;
  dated evidence, not proof that today's source behaves identically.
- **runtime-probed** - an executed fixed-seed dispatcher/engine run. *None in
  this audit.*
- **historical** - claims from prior audit folders or the changelog, used only
  as context and re-derived before being believed.

## Finding counts

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 3 | WEL-01, WEL-02, WEL-03 |
| Medium | 8 | CER-02, CER-07, WEL-04, WEL-05, WEL-06, WEL-07, WEL-08, WEL-09 |
| Low | 8 | WEL-10, WEL-11, WEL-12, WEL-13, WEL-14, WEL-15, WEL-16, WEL-17 |

`CER-02` and `CER-07` are preserved prior ids, re-derived against current
source. `WEL-*` are new ids for this audit.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-catalog.md` | pass (durability/renewal caveat) |
| 2 | `stage-02-enrolment-eligibility.md` | partial |
| 3 | `stage-03-record-practice-duties.md` | partial |
| 4 | `stage-04-sale-resolution.md` | partial |
| 5 | `stage-05-live-vs-advisory.md` | pass (one outlet caveat) |
| 6 | `stage-06-observation-alerts.md` | partial |
| 7 | `stage-07-failure-modes.md` | partial |
| 8 | `stage-08-profit-invariants.md` | technical: plausible / economic: not verifiable |
| - | `findings-and-fixes.md` | 19 findings with fixes and regression scenarios |
| - | `verification.md` | method, claim ledger, prior-report reconciliation, limits |

## What a complete welfare-certified loop would look like

1. Read `get_certifications`; see welfare terms and that it is reachable in-year.
2. `apply_certification` with justified acreage; pay the fee once; dated status
   recorded; refusal posts nothing.
3. Perform real herd/field work and file corroborated `log_certification_record`
   evidence each year.
4. Sell covered livestock products at eligible outlets; the 8% premium applies
   only while records are complete; a seeded audit can suspend and fine.
5. See status, records, next enabling tool and withheld reasons in observation.
6. Recover from a suspension through a paid reinstatement that preserves
   evidence, or through lapse; duplicate enrolment/payment fails safely.
7. Repeat in a second season with durable status and one record per year, and
   reconcile fee, work and premium into a positive or negative profit.

Stages 2-4 and 6-8 depart from that loop as documented in the findings.

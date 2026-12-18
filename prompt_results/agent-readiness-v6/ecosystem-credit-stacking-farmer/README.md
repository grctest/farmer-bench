# Agent readiness — the ecosystem-credit stacking farmer

**Audit target:** FarmBench `src/farmbench` as of this re-run, source-first.
**Strategy under test:** whole-farm revenue from verified carbon, water-quality and biodiversity credits, with **no** certification premium. Evidence, verification, once-only settlement and permanence/clawback carry the season.
**Method:** static source verification only. No tests, no check chain, no live model provider, and **no fixed-seed dispatcher probe** (operator withheld authorization). Runtime behaviour was not re-probed; every claim below is labelled by evidence class.

## Persona / run selection (recorded before evidence)

| Setting | Value | Why |
|---|---|---|
| Seed | **3** | A published reference seed; chosen so profitability of seed 1 is not assumed. Not used for any runtime claim here. |
| Ruleset | **standard / default** (no optional ecosystem-programme option) | The default path is the one an agent actually gets; auto-settlement must work without an injected catalog pricer. |
| Opening scenario | **default opening** — fields and machinery present, no livestock/apiary, no ecosystem records | Matches the narrow credit-only strategy; no enterprise cross-subsidy. |
| Horizon | **365 days / 1 crop year / 4 phases per day (1,460 ticks)** | A single season; anything with a bearing period beyond day 365 is not reachable. |

**Profitability is not established.** No runtime run was performed. Source arithmetic shows the mechanical payments (e.g. water quality 12 units/acre-year × 900 c = 10,800 c/ac before a 250 c/ac fee), but that is a price, not a proven profitable season. Seed/ruleset/horizon above are recorded for any future probe.

## Evidence classes used

- **source-verified** — derived from current `src/farmbench` and current `lat.md/` docs in this session.
- **committed-artifact** — a committed JSON/manifest/doc read as dated evidence, not proof of today's runtime.
- **runtime-probed** — none in this audit.
- **historical** — a prior audit report used only as a lead.

## Stage verdicts

| Stage | Gate focus | Verdict | Open findings |
|---|---|---|---|
| 1 | Practice mapping | **Fully functional** (with a latent helper drift) | EC-04 (Low) |
| 2 | Evidence authority | **Partially functional** | EC-02 (Medium), EC-04 (Low) |
| 3 | Single payment | **Partially functional** | EC-05 (Medium) |
| 4 | Permanence & NAV | **Partially functional** | EC-03 (Medium) |
| 5 | Reachability | **Partially functional** | EC-01 (Medium), EC-06/EC-07 (Low) |

Top blocking finding: **EC-01** — the annual enrollment tool `enroll_ecosystem_market` (`src/farmbench/tools/registry/advanced-systems.ts#enrollEcosystemTool`) omits the duplicate/stacking guards the season tool enforces, and enrolls despite failed practice evidence.

## Findings summary (severity-ranked)

| ID | Severity | One-line | Current symbol owner |
|---|---|---|---|
| EC-01 | **Medium** | Annual enrollment bypasses duplicate/stacking guards and fails-open on practice evidence | `advanced-systems.ts#enrollEcosystemTool` |
| EC-02 | **Medium** | Practice evidence is not year-bound; stale log rows satisfy a current-year claim | `ecosystem-markets.ts#ecosystemEvidenceValid`, `verification.ts#evaluatePracticeEvidence` |
| EC-03 | **Medium** | Permanence clawback has no Night caller; only voluntary cancel posts it | `ecosystem-markets.ts#ecosystemPermanenceClawback` |
| EC-05 | **Medium** | Two Night authorities disagree on settlement price and conflict checks | `financial-lifecycle.ts:246-315` vs `ecosystem-markets.ts#expireEcosystemRecordsForState` |
| EC-04 | **Low** | `requiredActionsForPractice` fails open to `['plant']` for unknown practices | `ecosystem-markets.ts#requiredActionsForPractice` |
| EC-06 | **Low** | Observation/opportunity readiness drift (hardcoded enabling tool; settled record still advertised) | `observe-views.ts:1803-1821`, `profit-opportunities.ts:646-650` |
| EC-07 | **Low** | Caller `loggedActions` accepted then discarded by annual enrollment | `advanced-systems.ts#enrollEcosystemTool`, `ecosystem-markets.ts#ecosystemFieldPracticeEligible` |

Counts: **Critical 0 · High 0 · Medium 4 · Low 3.**

`findings-and-fixes.md` has the full severity ranking, exact file/symbol fixes and positive/negative regression scenarios, plus the required **"Resolved since prior audit"** subsection (do not re-report those items as open).

## File index

- `stage-1-practice-mapping.md` — practice/credit mapping and eligibility.
- `stage-2-evidence-authority.md` — state-bound evidence and the year-bound gap.
- `stage-3-single-payment.md` — once-per-program-year verification and payment.
- `stage-4-permanence.md` — clawback, expiry and NAV carry.
- `stage-5-reachability.md` — tool exposure, deadlines, second season, recovery.
- `findings-and-fixes.md` — resolved items + ranked findings with fixes and regressions.
- `verification.md` — gate matrix, symbol-caller coverage, evidence discipline.

## Scope guardrails honoured

Farmer home life and post-death succession are out of scope. Hired labour/contractors are treated only as capacity inputs. Unrelated tech trees were not audited except where this credit strategy directly depends on them. No source, test, catalog, config or `lat.md/` file was modified; only this report folder was written.

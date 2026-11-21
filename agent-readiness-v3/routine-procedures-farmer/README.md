# Routine-procedures farmer — scenario readiness (v3 fresh audit)

## Scope

One narrow strategy: a stockmanship technician whose edge is done-right individual husbandry — dehorning, castration, tagging, hoof trimming, dental checks — performed by a skilled-enough operator, paid for, and banked as bounded records. The audit asks whether this paid, skill-gated, seed-complicated procedure tech tree is **exposed, reachable, and functional** end to end over a 365-day season through the public tool surface. Health programmes, mustered herd-work sessions, breeding and marketing are out of scope except where a routine procedure directly changes them (per prompt section 5).

Opening farm (seed 1) is a 60-head layer herd; only `tag_id` is legal for layers. Dehorn/castrate/hoof-trim/dental therefore require buying cattle, sheep or swine, which makes the acquisition path part of this scenario's reachability.

## Method

1. Read every non-test `lat.md/*.md` doc plus root `README.md` (excluded: `lat.md/tests/**`, `lat.md/.cache/**`, `plans/`, `deferred/`). Focus docs: `lat.md/livestock-systems.md#Routine procedures`, `lat.md/livestock.md#Herds`, `lat.md/community-welfare.md#Owner work capacity`, `lat.md/machinery-labor.md#Worker skill, authority, and standing rosters`, `lat.md/tool-domains.md`, `lat.md/tool-catalog.md`, and observation coverage in `lat.md/tools.md#Observations`.
2. Prompt 68 is a new prompt (27-91); no v1/v2 `routine-procedures-farmer` folder exists. The related v2 `cow-farmer` audit was skimmed for context only, not copied.
3. Adopted the persona; used fixed seed `1` through `createRun -> createSession -> invokeTool` with no model provider. Probes covered: procedure execution and skill gates; complication effects; operator/certification sources; vet/pregnancy/birth-assist cash; 365-day with-vs-without-procedure NAV comparison; and the adult-cattle purchase path. Because the workspace 9p mount was returning intermittent `EIO`, the exact current source tree was copied byte-for-byte to a local overlay workdir and the same public API was run there; all citations were independently verified against the workspace files.
4. Traced all seven stages in prompt section 3 against current code, not v1/v2 line numbers.
5. Verified source named in prompt section 4, plus the tool registry, fallback schemas, observation builder, sales path and invariants.

## Fresh bottom line

**What works now.** Routine procedures are genuinely live and settled. `applyRoutineProcedure` gates on skill and cash, posts a balanced `veterinary`/`cash` ledger entry, derives `finance.cashCents` from that freshly posted ledger, rolls a seeded draw on the `husbandry.routine` stream, and appends a bounded record with `complication` to the herd (`src/farmbench/engine/routine-husbandry.ts#applyRoutineProcedure`). The `manage_livestock` action table really dispatches all five procedures (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1395-1399`). Seed-1 probes confirmed: dehorn on 10 head posted $220 and a `PROC-0-1` record; an explicit `skill: 0.2` dental attempt returned `SKILL_TOO_LOW` and posted nothing; a complication reduced health 100 -> 95 and welfare 80 -> 79. Vet calls, pregnancy checks and birth assistance now derive cash from the ledger (post-v2 money fix verified still good). Procedure records are invariant-checked.

**What breaks now.** The skill gate is caller-trusted and effectively free (default `skill = 1`, default hired worker `skill = 1`), so a skilled technician has no real edge to earn. Complications stop at a health dent and a boolean — no treatment, no withdrawal, no follow-up cost. A 20-record cap silently ends all routine work after 20 calls. Procedure history/catalog/skill gaps are absent from observation and `get_herd_status`; only a raw `manage_livestock inspect` dump shows records. The `stockperson` specialty and certification exams do not feed procedure gating. Buying adult cattle with `adult: true` writes a negative-year genetics record and crashes the next Night invariant. A 365-day with/without-procedures probe ended exactly $29,800 apart in NAV — the procedure fees — with no offsetting reward, so procedures are presently cosmetic-to-net-negative rather than profitable discipline. Profitability floors remain an external-data item.

## Findings at a glance

Severity: **Critical** blocks a season or crashes state; **High** major advertised capability dead or misleading; **Medium** partial/dead mechanic or hidden state; **Low** doc/schema drift with small agent impact.

Status: **FIXED** = verified working in current code; **still-open** = known cross-persona item needing external data/decision; **NEW** = first recorded by this audit.

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | NEW | `buy_livestock adult: true` creates a negative-year genetics record; first Night tick throws `genetics record ... is invalid` |
| F2 | High | NEW | Skill gate is caller-trusted and defaults to 1; default hire is skill 1, so every floor passes with no earned expertise |
| F3 | High | NEW | Complications only dent `healthPct`; no `recordTreatment`, withdrawal, or treatment ledger cost |
| F4 | High | NEW | 20-record cap silently rejects all further procedures (`RECORD_CAP_EXCEEDED` 101 times in a 365-day probe) |
| F5 | Medium | NEW | No observation/read tool surfaces procedure dues, catalog, records or skill gaps; `get_herd_status` omits `procedures` |
| F6 | Medium | NEW | `stockperson` specialty and certification exams do not feed procedure gating |
| F7 | Medium | NEW | Procedure downstream welfare/sale signal is negligible; 20 procedures changed NAV only by their cash cost |
| F8 | Low | NEW | Provider schema omits `skill` but dispatch validation accepts it (caller-trusted override is undisclosed) |
| F9 | Low | NEW | Prompt names `livestock-health.ts#assessTreatmentPrecision`; the symbol actually lives in `livestock-husbandry.ts:688` |
| V1 | — | FIXED | Procedure fee posting derives `finance.cashCents` from the freshly posted ledger; invariant holds |
| V2 | — | FIXED | Vet / pregnancy check / birth assist all post balanced fee entries and derive cash from ledger |
| V3 | — | still-open | No profitability floor; fixed-cost/yield calibration needs external economic data (cross-persona) |

## Document map

| Stage | Document |
|---|---|
| 1. Orientation | [stage-1-orientation.md](stage-1-orientation.md) |
| 2. Skill gating | [stage-2-skill-gating.md](stage-2-skill-gating.md) |
| 3. Execution | [stage-3-execution.md](stage-3-execution.md) |
| 4. Downstream reads | [stage-4-downstream-reads.md](stage-4-downstream-reads.md) |
| 5. Vet interplay | [stage-5-vet-interplay.md](stage-5-vet-interplay.md) |
| 6. Complication costs | [stage-6-complication-costs.md](stage-6-complication-costs.md) |
| 7. Profit | [stage-7-profit.md](stage-7-profit.md) |
| Ranked findings and fixes | [findings-and-fixes.md](findings-and-fixes.md) |

## Severity legend

- **Critical**: crashes the run or blocks acquiring the herds the strategy needs.
- **High**: an advertised pillar (skill, complication, bounded-history continuity) is dead or misleading.
- **Medium**: real mechanic exists but is hidden, under-wired, or economically inert.
- **Low**: documentation/schema drift with small but real agent impact.

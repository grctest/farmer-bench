# Routine-procedures farmer — agentic readiness audit (v4)

## Scope

One narrow strategy: a stockmanship technician whose edge is done-right individual husbandry — dehorning, castration, tagging, hoof trimming, dental checks — performed by a skilled-enough operator, paid for, and banked as bounded records. The audit asks whether this paid, skill-gated, seed-complicated procedure tech tree is exposed, reachable, and functional end to end over a 365-day season through the public tool surface. Health programmes, mustered herd-work sessions, breeding, and marketing are out of scope. Opening farm (seed 1) is a 60-head layer herd; only `tag_id` is legal for layers, so the other procedures require buying cattle/sheep/swine.

This is a current-state re-analysis of prompt 68. There is no v1 or v2 folder for this scenario; `agent-readiness-v3/routine-procedures-farmer/` is the sole prior audit (nine NEW findings F1–F9, two FIXED V-items, one still-open V3 item). CHANGELOG.md and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation) were consulted for post-v3 fixes; every finding was re-derived against current source.

## Method

1. Read the prompt in full, the v3 README and findings, and the V3-remediation/persona sections of `lat.md/agent-readiness.md` plus CHANGELOG.md.
2. Re-verified all findings by opening cited `src/...` files with current line numbers.
3. Light fixed-seed probe under `/tmp/opencode` with `./node_modules/.bin/bun`: `buy_livestock({speciesId:'beef_cow_calf', head:2, adult:true})` returned `OK` with `herdId:H-002`, a following `end_phase` returned `OK` (no invariant throw), and `schedule_sync_protocol` on H-002 returned `OK` — directly confirming the post-v3 birth-year fix (v3 F1). Other findings are **source-verified, runtime not re-probed**. No live model provider was used.

## Fresh bottom line

**Three fixes landed; six findings remain open.** The V3 findings remediation pass fixed the adult-purchase birth-date crash: `src/farmbench/engine/livestock-cohorts.ts#purchaseBirthDate:843-852` clamps `bornYearIndex = Math.max(0, Math.floor(ordinal/365))` and `bornDay` into 1..365, and `registry-livestock-sales.ts:1200-1213` uses it — probe-confirmed (F1 FIXED). Complications are now consequential: `src/farmbench/engine/routine-husbandry.ts:164-204` calls `recordTreatment`, sets `withdrawalTicks`/`followUpDueDay`/`complicationCostCents`, and posts a second ledger line (F3 FIXED). The 20-record cap is now a bounded ring that drops the oldest record (`:144-148`) instead of silently rejecting (F4 FIXED).

Still open: the skill gate remains caller-trusted with a default of 1 (F2, `registry-livestock-husbandry.ts:1326`); procedure dues/catalog/records are absent from observation and `get_herd_status` (F5); `stockperson` specialty and certification still do not feed gating (F6); the downstream welfare/sale signal is still economically inert (F7); the provider schema still omits `skill` while dispatch accepts it (F8); and the prompt's `assessTreatmentPrecision` citation still points to the wrong file (F9). V1/V2 money fixes remain FIXED; V3 profitability remains still-open. No finding is NEW or REGRESSED.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | Critical | FIXED (probe-confirmed) | Adult purchase no longer writes a negative birth year/crashes the next tick. |
| F2 | High | still-open | Skill gate caller-trusted, defaults to 1; no earned expertise needed. |
| F3 | High | FIXED | Complications now post treatment, withdrawal, cost, follow-up, ledger line. |
| F4 | High | FIXED | 20-record cap is now a ring buffer; no silent end-of-year rejection. |
| F5 | Medium | still-open | No observation/read tool for procedure catalog, dues, gaps, or records. |
| F6 | Medium | still-open | `stockperson` specialty and certifications do not gate procedures. |
| F7 | Medium | still-open | Procedure downstream welfare/sale signal economically inert. |
| F8 | Low | still-open | Provider schema omits `skill`; dispatch validation accepts it. |
| F9 | Low | still-open | Prompt cites `livestock-health.ts#assessTreatmentPrecision`; symbol is in `livestock-husbandry.ts`. |
| V1 | — | FIXED | Procedure fee posting derives `finance.cashCents` from the posted ledger. |
| V2 | — | FIXED | Vet/pregnancy/birth-assist fees derive cash from the ledger. |
| V3 | — | still-open (external) | No profitability floor; fixed-cost/yield calibration needs external data. |

## Document map

- `stage-1-orientation.md` — procedure history/skill visibility (F5).
- `stage-2-skill-gating.md` — skill floors and operator sources (F2/F6/F8).
- `stage-3-execution.md` — paid actions, seeded complications, bounded records (F3/F4).
- `stage-4-downstream-reads.md` — welfare/health/sale-gate reads (F5/F7).
- `stage-5-vet-interplay.md` — vet/check/birth-assist cash (V2).
- `stage-6-complication-costs.md` — treatment, withdrawal, condition cost (F3).
- `stage-7-profit.md` — reward vs cosmetic procedures (F7/V3).
- `findings-and-fixes.md` — severity-ranked findings, exact fixes, v3 closure list.

## Severity legend

- **Critical** — crashes the run or blocks acquiring needed herds.
- **High** — advertised pillar (skill, complication, bounded history) dead or misleading.
- **Medium** — real but hidden, under-wired, or economically inert mechanic.
- **Low** — doc/schema drift with small agent impact.
- **Status** — `FIXED` = prior finding closed by an applied post-v3 fix; `still-open` = confirmed current; `NEW`/`REGRESSED` = surfaced or worsened in v4.

# Conception-to-weaning farmer — agentic readiness audit (v4)

Fresh current-state re-analysis of prompt 90 (`prompts/90-conception-to-weaning-farmer.md`): can a calf-crop maximiser turn conception, dystocia, colostrum and neonatal care into weaned, saleable head over one 365-day season?

## Scope

- In scope: the seven prompt §3 stages and the §4 symbols in `livestock-ration.ts`, `livestock-breeding.ts`, `livestock-husbandry.ts`, `livestock-nutrition.ts`, `livestock-depth.ts`, `livestock.ts`, `advanced-reproduction.ts`, the breeding/neonatal/sale tools and `buildObservation`.
- Out of scope: index-based mate selection, embryo transfer, ration optimisation and price strategy except where a reproductive decision changes them.

## Method

1. Read the prompt in full and the v3 `conception-to-weaning-farmer/` README, findings and all seven stage docs; v1/v2 have no folder for this prompt. Sibling `colostrum-neonatal-farmer`, `breeding-genetics-farmer` and `advanced-reproduction-farmer` v3 findings were consulted for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2, Post-v2, Final, V3 sweep, V3 findings remediation) to learn which v3 findings were fixed after v3.
2. Re-opened every cited `src/...` file and confirmed each symbol/line against the current tree.
3. Light seed-1 probe from `/tmp/opencode/v4-probe.ts`: `wean_calves` **absent** from the public tool registry. All other findings are **source-verified, runtime not re-probed**; no fed-vs-missed survival A/B was rerun. No probe result is fabricated.

## Fresh bottom line

The colostrum edge is now partly real: **CW-01 PARTIAL** — `neonatalCover` derived from `calvesFed`/`newborns` (`src/farmbench/engine/livestock-nutrition.ts:330-336`) feeds an explicit neonatal-mortality term in `dailyMortality` (`livestock-reserves.ts:242-247`) and the Night tick (`livestock-tick.ts:945-949`), so missed colostrum now costs live calves. **CW-08 FIXED** — assisted births now pass a colostrum reserve (`registry-livestock-husbandry.ts:776,1434`). **CW-04 PARTIAL** — both live `conceptionProbability` callers now pass `tMaxC`, though ration/condition are still absent. The defining gap remains: there is still no wean stage, weaned-head product or weaning-weight gate (CW-02, probe-confirmed), and no reproductive NAV reward (CW-03 PARTIAL — seed 1 −478,835c, seeds 2/3 profitable). Gestation is still deterministic (CW-06), dystocia still needs a caller-supplied sire weight (CW-05), and the colostrum window still has no alert (CW-07). No NEW or REGRESSED defects.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| CW-01 | Critical | PARTIAL | Colostrum coverage now drives neonatal mortality; no weaning/NAV effect. |
| CW-02 | Critical | still-open | No wean tool, weaned state/product or weight gate (probe-confirmed). |
| CW-03 | Critical | PARTIAL | Seeds 2/3 profitable; seed 1 −478,835c; no calf-crop reward. |
| CW-04 | High | PARTIAL | `tMaxC` now passed by both callers; ration/condition still absent. |
| CW-05 | High | still-open | Dystocia still needs a supplied sire weight; no alert. |
| CW-06 | High | still-open | Gestation advance still deterministic. |
| CW-07 | High | still-open | 1-day colostrum window still has no observation alert. |
| CW-08 | High | FIXED | `assist_birth` now banks a colostrum reserve. |
| CW-09 | Medium | still-open | Bought-bred herds still lack a `parturition` scheduled item. |
| CW-10 | Medium | PARTIAL | Colostrum now writes a chain-audit row; still no ledger cost. |
| CW-11 | Medium | still-open | Deficiency flags still caller-invented. |
| CW-12 | Medium | PARTIAL | `beef-calf` is now a published process product. |
| CW-13 | Medium | still-open | `send_to_processing` still reads `headCount` only. |
| CW-14 | Low | still-open | `mortalityCheck` remains a superseded stub. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Breeding readiness, condition, gestation visibility |
| [stage-2-conception.md](stage-2-conception.md) | Conception drivers and service timing |
| [stage-3-gestation.md](stage-3-gestation.md) | Gestation advance and loss risks |
| [stage-4-calving.md](stage-4-calving.md) | Dystocia risk and birth assistance |
| [stage-5-neonatal.md](stage-5-neonatal.md) | Colostrum window, minerals, early mortality |
| [stage-6-weaning.md](stage-6-weaning.md) | Surviving head to saleable weaned head |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed calf-crop economics |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings, v3→v4 status, exact fixes |

## Severity legend

- **Critical** — the strategy's core loop or score is non-functional/cosmetic.
- **High** — a named mechanic is unreachable or unobservable for this persona.
- **Medium** — functional but misleading, costly or requiring undiscoverable arguments.
- **Low** — documentation/stub clarity.
- Status: **FIXED** verified closed; **PARTIAL** improvement with residual; **still-open** re-confirmed; **NEW**/**REGRESSED** none for this scenario.

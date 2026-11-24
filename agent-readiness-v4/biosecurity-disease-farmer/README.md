# Biosecurity and reportable-disease farmer — agentic readiness audit (v4)

A fresh current-state audit of whether a disease-containment officer can quarantine arrivals, vaccinate, certify movements, honour standstills, report notifiable disease and depopulate with indemnity through a 365-day dispatcher season. v4 re-derives every v3 finding against current source.

## Scope

- In scope: disease/quarantine/standstill orientation, prevention, arrival control, outbreak reporting, sale gates, depopulation and indemnity, fixed-seed profit (`prompts/53-biosecurity-disease-farmer.md` §3).
- Out of scope: routine care schedules, rations, breeding, price strategy, home life and succession (§5).

## Method

1. Read `prompts/53-biosecurity-disease-farmer.md` in full; read the v3 folder fully; consulted v1/v2 for reference. Read `CHANGELOG.md` and `lat.md/agent-readiness.md` (V2 re-analysis, Post-v2, Final, V3 scenario sweep, V3 findings remediation).
2. v1/v2/v3 fixes were consulted and re-verified against current source. Every v3 finding was re-opened in `src/`; the shipped v3 regressions (`tests/unit/engine/v3-livestock-fixes.test.ts`, `tests/unit/tools/v3-crossfile-livestock.test.ts`, `tests/unit/engine/v3-owner-wave-fixes.test.ts`) were read as corroborating evidence.
3. Runtime limit: no new fixed-seed dispatcher probe was run ("source- and regression-test-verified, runtime not re-probed").

## Fresh bottom line

**Four v3 findings are now fixed, one is PARTIAL, five remain open; no NEW or REGRESSED defect was found.** BIOS-1 (CRITICAL) is FIXED: both standstill and depopulation notices use `uniqueNoticeId` (`tools/livestock/registry-livestock-followups.ts:338,454`), verified by `tests/unit/engine/v3-owner-wave-fixes.test.ts:184-206`. BIOS-2 is FIXED: natural pathogens are now notifiable (`NATURAL_NOTIFIABLE_PATHOGENS`, `isNotifiablePathogen`, swine `asf`/`prrs`, `REPORTABLE_PATHOGENS` includes `prrs`; `engine/livestock-reportable.ts`), verified by `tests/unit/tools/v3-crossfile-livestock.test.ts:96-118`. BIOS-3 is FIXED: `saleGateForHerd` now blocks quarantine and arrival standstill and is used by sale paths (`engine/livestock-cohorts.ts`; tests at `v3-livestock-fixes.test.ts:301-325`, `v3-crossfile-livestock.test.ts:120-136`). BIOS-4 is FIXED: `depopulateFollowup` passes the engine-owned rate and ignores a caller override (`registry-livestock-followups.ts:473-477`). BIOS-5 is FIXED: biosecurity args are in `V3_HANDLER_ARG_KEYS` (`tools/input-schema-fallbacks.ts:164-177`) and the `manage_livestock` description enumerates the actions (`tools/livestock/livestock.ts:17`). BIOS-10 is PARTIAL: published flags verified bidirectionally, 2/3 profitable with seed 1 unprofitable.

**Still open:** standstill clocks/certificate blocks are absent from observation (BIOS-6); vaccination coverage is still count-based and pathogen-blind (BIOS-7); unreported high-path-AI movement still evades its standstill without a deterministic fine (BIOS-8, partial); `manage_livestock action=vaccinate` is still a dead action (BIOS-9). FIX-1 mechanics remain verified working.

## Findings at a glance

| ID | Severity | Status | Summary |
|---|---|---|---|
| BIOS-1 | Critical | FIXED | Duplicate standstill/depopulation notice ids deduplicated. |
| BIOS-2 | High | FIXED | Natural outbreaks are notifiable and indemnifiable. |
| BIOS-3 | High | FIXED | Unified sale gate blocks quarantine and arrival standstill. |
| BIOS-4 | High | FIXED | Indemnity rate engine-owned; caller rate ignored. |
| BIOS-5 | High | FIXED | Biosecurity args provider-expressible and documented. |
| BIOS-6 | Medium | still-open | Standstill clocks/certificate blocks absent from observation. |
| BIOS-7 | Medium | still-open | Vaccination coverage count-based, pathogen-blind, no expiry. |
| BIOS-8 | Medium | still-open (partial) | Evasion still committable; no deterministic fine. |
| BIOS-9 | Low | still-open | Dead `manage_livestock action=vaccinate`. |
| BIOS-10 | Medium | PARTIAL | Published flags verified bidirectionally; 2/3 profitable, seed 1 unprofitable, no clean-herd band. |
| FIX-1 | — | verified working | Predation/hygiene, purchase movement, standstill blocks, indemnity posting. |

## Document map

| Document | Stage |
|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Disease state, quarantine flags, standstill clocks |
| [stage-2-prevention.md](stage-2-prevention.md) | Vaccination, barn hygiene, disposal risk |
| [stage-3-arrival-control.md](stage-3-arrival-control.md) | Quarantine, arrival standstill, certificates |
| [stage-4-outbreak.md](stage-4-outbreak.md) | Pathogen advance and notifiable reporting |
| [stage-5-standstill-and-sale-gates.md](stage-5-standstill-and-sale-gates.md) | Movement blocks, sale gates, withdrawal |
| [stage-6-depopulation.md](stage-6-depopulation.md) | Standstill orders, plans, indemnity settlement |
| [stage-7-profit.md](stage-7-profit.md) | Fixed-seed containment payoff |
| [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked findings and exact fixes |

## Severity legend

- **Critical** — routine intended action crashes the run.
- **High** — core containment premise missing, bypassable or undiscoverable.
- **Medium** — real but cosmetic/gameable or no economic payoff.
- **Low** — observability gap, dead action or advisory residual.
- Status: **FIXED** verified closed; **PARTIAL** sub-item closed but headline goal unmet; **still-open** re-confirmed present; **NEW**/**REGRESSED** none here.

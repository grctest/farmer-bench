# Small-ruminant sheep / lamb farmer — agent-readiness audit (v2 re-analysis)

## Scope

This folder audits FarmBench for **agentic readiness under one narrow strategy**: a
small-ruminant farmer running sheep for **wool and lamb**, plus pasture, shearing,
hoof/parasite care, guardian-dog support and cull sales. It is a genuine re-analysis
against the current tree (post 7-pass fix programme), not a copy of the stale v1
folder at `agent-readiness/small-ruminant-sheep-lamb-farmer/`.

Scope guardrails: cattle, pigs, bees, dairy, poultry, apiary and crop-for-sale trees
are excluded except where they supply forage or a sale path for sheep products.
Owner home life and succession are out of scope; owner fatigue is in scope only as
an operational capacity constraint.

## Method

1. Read every non-test `lat.md/*.md` design doc plus root `README.md`, with special
   attention to `livestock-systems`, `livestock`, `nutrient-herd-detail`,
   `community-welfare`, `environmental-systems`, `events-markets`,
   `marketing-channels`, `tool-catalog`, `tool-plumbing`, `tools`, `simulation`,
   `scheduler`, `agent-readiness` and `enterprise-economics`.
2. Read `agent-readiness/implementation-status.md` and `CHANGELOG.md` for the stated
   current state, then re-derived every finding from current `src/**` — v1 line
   numbers were not trusted.
3. Adopted the persona and drove fixed-seed (`seed: '1'`) probes through the real
   public dispatcher (`createRun` → `createSession` → `invokeTool` →
   `end_phase`/`end_day`), provider-free. Probes covered acquisition, registration,
   chores, routine procedures, weigh/drench, hoof-trim booking, both shearing paths,
   predation controls, lamb/wool sales and the buy→weigh→cull exploit. Results are
   cited in the stage docs.
4. Traced each of the seven stages in the prompt's section 3 for exposed / reachable
   / functional (real state mutation and settlement, not notice-only).

## Bottom line (FRESH — current tree)

The narrow sheep branch is now **largely functional and economically honest at the
tool boundary**. All five v1 S1 blockers are FIXED and verified: same-day input
orders no longer crash the tick, `buy_livestock`'s advertised schema now carries
`species`/`head`, weigh sessions default to the 80 kg sheep baseline (the
+$105,925 buy→weigh→cull arbitrage is gone), the two shearing paths share one
`woolLastShearYearIndex` so one clip cannot be double-credited, and a genuine,
catalog-priced `lamb` lot is minted by `process_livestock` while `collect` refuses
to relabel wool as lamb. Wool and lamb sales settle real cash with a welfare
premium; predation controls and night settlement are live.

What remains open is **discoverability and a handful of dead/partial mechanics**,
not run-ending bugs: a bookable `hoof_trim` herd-work session that can never be
completed, an unreachable guardian-dog animal chore, unreachable grazing-gate
functions, an inverted stocking-condition sign, a care-ledger vs feed-reserve split,
thin orientation for sheep-specific due dates, inert skill/species gates on routine
procedures, a display-only vaccine cold chain, and the project-wide lack of
fixed-cost/yield calibration (no profitability floor). None of these terminate a
365-day sheep season; together they mean the branch is credible but not yet a
polished, self-describing benchmark.

## Findings at a glance

Legend: **FIXED** = v1 finding re-derived against current source and verified closed;
**still-open** = confirmed present in current source. Severity: **S1** blocker,
**S2** major, **S3** minor/moderate. IDs match `findings-and-fixes.md`.

| ID | Severity | Status | Summary |
|---|---|---|---|
| F1 | S1 | FIXED | Same-day `order_input` calls no longer duplicate a notice id (`uniqueNoticeId`). |
| F2 | S1 | FIXED | `buy_livestock` provider schema now exposes `species`/`head` via merged fallback keys. |
| F3 | S1 | FIXED | Weigh default uses `DEFAULT_CULL_WEIGHT_KG`; cull pricing catalog-derived; +$105k arbitrage closed. |
| F4 | S1 | FIXED | Both shearing paths share `woolLastShearYearIndex`; one clip per flock-year. |
| F5 | S1 | FIXED | `process_livestock` mints a real `lamb` lot; `collect` rejects wool→lamb relabeling. |
| F6 | S2 | still-open | Booked `hoof_trim` herd-work session can never be completed. |
| F7 | S2 | still-open | `walk_guardian_dogs` chore unreachable (no buyable dog species). |
| F8 | S2 | still-open | `checkRotation`/`grazePaddock` have no tool caller; `rotate_pasture` bypasses rest gates. |
| F9 | S2 | still-open | Overstocking condition penalty added with inverted sign (improves health). |
| F10 | S2 | still-open | Feed/water reserve and care ledger updated by different tools. |
| F11 | S3 | still-open | Orientation omits sheep-specific dues; `get_species_status` returns a count; alerts name no enabling tool. |
| F12 | S3 | still-open | Routine-procedure skill gate inert, costs per-head, no species gate. |
| F13 | S3 | still-open | `vaccineEfficacy` cold chain is display-only. |
| F14 | S3 | still-open | `buy_livestock` ignores facility headroom; flat species cap only. |
| F15 | S3 | still-open | Processor daily capacity not enforced; bought ewe modeled as ~131 days old. |
| F16 | S3 | still-open | Forage budget advisory-only; duplicated predator constants; write-only fields. |
| N1 | S3 | still-open (NEW) | Drench withdrawal consequence not disclosed by `manage_herd_work` result; dual cull paths differ on standstill. |
| N2 | S3 | still-open (NEW) | `manage_predation install` requires an undocumented `controlId`; wrong key silently rejects. |

## Document map

- [stage-1-orientation.md](./stage-1-orientation.md) — care-due view, species status, welfare, alerts.
- [stage-2-acquisition.md](./stage-2-acquisition.md) — buying sheep, feed/minerals, pasture, housing.
- [stage-3-registration-and-chores.md](./stage-3-registration-and-chores.md) — species detail, chores, feed/water care.
- [stage-4-routine-procedures.md](./stage-4-routine-procedures.md) — dehorn, castrate, tag, hoof trim, dental.
- [stage-5-health-and-shearing.md](./stage-5-health-and-shearing.md) — vaccination, FEC drench, shearing, cold chain.
- [stage-6-predation-and-pasture.md](./stage-6-predation-and-pasture.md) — predation controls, rotation, stocking, hay.
- [stage-7-sale-and-profit.md](./stage-7-sale-and-profit.md) — wool/lamb/cull sales and season profitability.
- [findings-and-fixes.md](./findings-and-fixes.md) — severity-ranked findings, status, evidence, exact fixes.

All statements describe the repository at re-analysis time. Source citations use
current line numbers; `lat.md` links give the design intent.

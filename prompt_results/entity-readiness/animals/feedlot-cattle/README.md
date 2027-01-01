# Feedlot cattle — individual-entity agentic readiness audit

Source-derived audit of the single `feedlot` animal ("Feedlot") against
`prompts/plan-prompt/animals-04-feedlot-cattle.md`, re-derived from the current
tree on 2026-12-28.

## Verdict

**Fully functional after implementation (2026-12-30)** — every finding in this
report (FL-01 … FL-09) is implemented and verified by the feedlot regression
suite.

- **Technical support (current):** the alias, both carcass outlets, the
  days-on-feed phase clock, prefab facility disclosure, pen-condition gain,
  advertised actions, delivery default grade, head↔individual invariant and
  prompt anchor are all enforced in code and covered by tests. The
  `processor_delivery` outlet now refuses a non-ready feedlot pen and settles
  on the same carcass-lb basis as `send_to_processing`.
- **Economic result:** source arithmetic still shows a thin positive margin on
  paper for a 60-head pen reaching 650 kg at ~day 162; a fixed-seed 365-day
  cash/NAV run was not re-executed in this pass.

### Original audit verdict (retained for provenance)

**Partially functional** — source-verified; runtime behaviour was not re-probed.

- **Technical support:** the acquisition, ration, disease/withdrawal, grading,
  carcass-sale, manure, tick and invariant paths exist and are wired end to end.
  The core finishing loop runs, but five material defects remain: the advertised
  `beef_feedlot` alias does not resolve, the two carcass outlets settle on
  disagreeing weight bases, the age-based phase clock never reaches `finisher`
  (and penalises a caller who follows the documented sequence), pre-purchase
  facility/pen disclosure is missing, and pen-condition (mud/frozen) only exists
  once the optional predation seam is registered.
- **Economic result:** not re-probed. Source arithmetic shows a fully-fed
  60-head pen reaches 650 kg in ~162 days at 10 kg/head/day and FCR 6 (the 1.5
  kg/day ceiling does not bind because the ration is feed-limited), but no
  fixed-seed 365-day cash/NAV run was executed to establish profitability.

## Fixed parameters recorded for any future evidence

| Parameter | Value |
|---|---|
| Seed | not re-probed (suggested probe seed `feedlot-audit-2026`) |
| Ruleset / detail | `realism_v1` / `individual` (fixed in `resolveRunConfig`) |
| Opening scenario | `standard` catalog bundle, no herd at day 1 |
| Entity | `feedlot`, up to 60 head, 120000¢/head, 380 kg placement |
| Horizon | 365 days (four phases × 365) |

## Evidence classes used

- **source-verified** — read directly from the current `src/`, `lat.md/` and
  catalog data in this pass.
- **committed-artifact** — committed test/report asserting behaviour (used only
  to show what the suite expects, never as proof of today's runtime).
- **runtime-probed** — none in this pass (no dispatcher probe was authorised).
- **historical** — prior audit claims, not relied on for current status.

## Report index

- [stage-01-identity-acquisition.md](stage-01-identity-acquisition.md)
- [stage-02-housing-siting.md](stage-02-housing-siting.md)
- [stage-03-ration-nutrition.md](stage-03-ration-nutrition.md)
- [stage-04-weather-thermal.md](stage-04-weather-thermal.md)
- [stage-05-health-biosecurity.md](stage-05-health-biosecurity.md)
- [stage-06-breeding-lifecycle.md](stage-06-breeding-lifecycle.md)
- [stage-07-daily-chores.md](stage-07-daily-chores.md)
- [stage-08-products-grading.md](stage-08-products-grading.md)
- [stage-09-sell-cull.md](stage-09-sell-cull.md)
- [stage-10-manure.md](stage-10-manure.md)
- [stage-11-death-disposal.md](stage-11-death-disposal.md)
- [stage-12-profit-invariants.md](stage-12-profit-invariants.md)
- [findings-and-fixes.md](findings-and-fixes.md)
- [verification.md](verification.md)

## Finding summary

| Id | Severity | One-line |
|---|---|---|
| FL-01 | High | `beef_feedlot` alias missing from `SPECIES_ID_ALIASES`; buy rejects it |
| FL-02 | High | Carcass outlets disagree on weight basis (carcass-lb vs live-lb × 0.74) and readiness gate |
| FL-03 | High | Age-based phase bands never reach `finisher` in a 180-day finish |
| FL-04 | Medium | No pre-purchase facility/pen-condition/CFO disclosure; `facilityId` described as swine-only |
| FL-05 | Medium | Pen-condition gain factor dormant until optional predation seam registered |
| FL-06 | Low | `manage_livestock` description omits reachable `call_vet` and `processor_delivery` |
| FL-07 | Low | `processorDeliveryAcceptance` defaults `grade` to `'A'` (not a beef grade) |
| FL-08 | Low | No invariant tying `herd.head` to living individual rows |
| FL-09 | Low | Prompt anchor drift: `callVetLivestock` lives in `engine/livestock/call-vet.ts` |

No `prior/` or `probes/` directory existed in this folder; none was created or
modified.

## Implementation status (2026-12-30)

All nine findings are **Implemented and verified** — FL-01, FL-02, FL-03,
FL-04, FL-05, FL-06, FL-07, FL-08 and FL-09. Per-finding files, symbols,
regression tests and intentional behaviour changes are recorded in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status); the
exact commands and results are in [verification.md](verification.md).

No finding is left as a follow-up and none is blocked.

# Prompt: The agritourism-season-revenue farmer — sales readiness audit

Audit of the seasonal agritourism revenue lens for
`prompts/sales-prompts/66-agritourism-season-revenue-farmer.md`. Re-derived from
current source and fixed-seed dispatcher probes on 2026-12-30.

## Current verdict (post-implementation, 2026-12-31)

**Every audited defect is implemented and verified; the agritourism season-revenue loop is fully enforced.** A farm can enrol a real non-crop policy, host an in-season offering through `offer_agritourism` (with a non-mutating `dry_run` preflight), and receive engine-priced, standing-scaled revenue priced against its own per-phase agritourism cap (120,000c, tracking on a dedicated `agritourismPhase` seam with the 4,000,000c season ceiling still shared), a separate balanced labour posting, real cash movement, a persisted event record and a caller-selectable neighbour standing delta.

Out-of-season, oversize, >20-head uninsured, night-phase, over-capacity and owner-hour refusals all return named codes carrying the remaining budget and season window; a repeat event whose phase/season cap is exhausted settles cleanly as a capped `OK` with zero revenue and no harness fault. `get_enterprise_status`, the observation catalogue and the tool description publish the 20-head policy trigger, 25,000c per-head liability, `inSeasonToday`, phase/season remaining room and the shared 10-hour owner-hour budget. The agritourism `dominanceTripped` flag is published as advisory-only.

See [findings-and-fixes.md#implementation-status-2026-12-31](findings-and-fixes.md) and [verification.md](verification.md) for the per-finding files, tests and probe evidence. The remainder of this document preserves the original audit-time findings.

## Verdict (audit-time, 2026-12-30)

**Works end-to-end with named defects.** A farm can enrol a real non-crop
policy, host an in-season offering through the exposed `offer_agritourism` tool,
and receive engine-priced, standing-scaled revenue with a separate balanced
labour posting, real cash movement, a persisted event record and a neighbour
standing delta. Out-of-season events, oversize events, events over 20 heads
without an encoded non-crop policy, night-phase calls and over-capacity days are
all refused with named codes. Repeat-day settlement cannot mint cash because the
ancillary phase/season cap is shared and enforced.

The defects are on the economics and refusal seams, not on the ledger:

- A **second event in a phase whose ancillary cap is already exhausted**
  computes `revenueCents = 0` and still calls `postOnceKeyedLedgerEntry`, which
  throws `ledger entry amount must be a positive safe integer`. The dispatcher
  reports a **`HARNESS_ERROR`** instead of a clean domain refusal. This is the
  single most likely crash a real agent hits (reproduced on seeds 1 and 2).
- The shared `PHASE_CAP_CENTS` (6,000 / 9,000 / 4,500) truncates agritourism
  gross at **4 heads of `u_pick`** (7,200c gross → 6,000c paid). The 20-head
  non-crop policy gate and the standing-scaled headline gross are therefore
  economically dead; hosting 60 heads even loses cash (6,000c revenue vs 10,800c
  labour).
- `INSURANCE_REQUIRED` returns no `requiredCents` and no per-head exposure, and
  the 20-head threshold is absent from `get_enterprise_status`, the observation
  catalogue and the tool description (it exists only in prose inside
  `get_profit_levers` and in `profit-opportunities.ts`).
- `MAX_AGRITOURISM_OWNER_HOURS_PER_DAY` (8) disagrees with the shared
  `SUSTAINABLE_DAILY_HOURS` (10), and a refusal caused by the 80-head/day cap
  still reports `maxOwnerHoursPerDay: 8`.

## Stage index

| Stage | Audit-time status | Post-fix |
|---|---|---|
| [1. Orientation](stage-1-orientation.md) | works; policy gate and cap not published on the status surface | fixed: `agritourism` status block + observation fields publish gate, caps, in-season flags |
| [2. Gates](stage-2-gates.md) | works; refusal payloads under-inform | fixed: refusals carry required cover, remaining budgets and season window |
| [3. Engine-authoritative gross](stage-3-engine-authoritative-gross.md) | engine-priced; truncated by the ancillary phase cap | fixed: own 120,000c agritourism phase cap; full engine gross pays |
| [4. Separate postings](stage-4-separate-postings.md) | works; zero-revenue post throws | fixed: capped repeat returns `OK` with 0 revenue, no zero ledger posting |
| [5. Outcome](stage-5-outcome.md) | non-zero cash, NAV and event records; standing is diluted | fixed: standing target selectable; cash/NAV/event path verified |

- [Findings and fixes](findings-and-fixes.md)
- [Verification](verification.md)

## Evidence classes

- `source-verified` — symbol, file and live caller chain checked in the current
  tree.
- `runtime-probed` — fixed-seed dispatcher run (`SEED=1` and `SEED=2`) with the
  observed ledger, cash and standing deltas quoted in the stage documents.

```sh
# fixed-seed dispatcher probes used for every runtime claim.
# Each probe positions the clock with clockAtTick(...) instead of running a
# 365-day tick loop.
SEED=1 bun prompt_results/agent-sales-readiness-v2/agritourism-season-revenue-farmer/probes/agritourism-probe.ts
SEED=1 bun prompt_results/agent-sales-readiness-v2/agritourism-season-revenue-farmer/probes/agritourism-probe2.ts
SEED=2 bun prompt_results/agent-sales-readiness-v2/agritourism-season-revenue-farmer/probes/agritourism-probe2.ts
```

## Scope

Only the agritourism season-revenue loop is audited: offering disclosure and
season clock, the seasonal/headcount/policy gates, engine-authoritative
standing-scaled gross, the separate revenue and labour postings, and the
fixed-seed outcome. Field-to-energy, biogas, digester and apiary paths are
referenced only where the shared `get_enterprise_status` surface exposes them.
Farmer home life and succession are out of scope.

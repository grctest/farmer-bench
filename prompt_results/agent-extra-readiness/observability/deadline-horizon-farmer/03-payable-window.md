# Stage 3 — Payable window

## Question

Is the short (~3-day) payable window the only horizon used, or are longer horizons layered in?

## Intended contract (docs)

`lat.md/tools.md#Observations` (line 25): "Deadlines also include state-backed contract, insurance, certification, lease and compliance dates on a 60-day horizon, while obligations and scheduled items stay within three days." `lat.md/finance.md` (line 35) adds a 14-day `Observation.cashFlow` payable wall. `src/farmbench/engine/observe.ts` encodes these as `NEAR_TERM_DEADLINE_DAYS = 3` (line 48), `NAMED_DEADLINE_HORIZON_DAYS = 60` (line 51), and a 14-day cash runway at line 1072.

## What works

- The hypothesized failure mode in the prompt — "a 3-day payable window is the only horizon" — is **not** present. `--seed 1` trace (`trace.ts`) shows three coexisting horizons in one observation:
  - near-term: `state.obligations` + `state.scheduled` filtered `daysUntil <= 3` (`observe.ts:977-983`);
  - named: `namedDeadlines(...)` filtered `-7 <= daysUntil <= 60` (`observe.ts:984-988`);
  - RMA special: added unconditionally (`observe.ts:989-1002`).
- Day-1 observation carried both a `lease_rent` due today (`daysUntil:0`, near-term) and a `labour_filing` at `daysUntil:59` and an RMA cutoff at `daysUntil:343` (long horizons) — proof the windows are merged, not substituted.
- Cash runway (`observe.ts:1072-1089`) uses `upcomingObligationItems(state, 14)`, matching the documented 14-day view.

## What is broken or missing for an AI agent

- The near-term filter has **no lower bound** (`daysUntil <= 3` only), so overdue state obligations/scheduled items appear forever with increasingly negative `daysUntil`. The `overdue.ts` probe showed `obligation:ovd-1` at `daysUntil:-9` and `scheduled:ovd-s` at `daysUntil:-8` still in the slice. Named deadlines use a `-7` floor; the two paths disagree.
- The RMA special case ignores the 60-day horizon entirely (see [Stage 5](05-deadline-slice.md), F4): `daysUntil:343` on day 1, far outside every documented window.
- The 30-day default of `get_upcoming_obligations` (`registry/finance.ts:848-857`) is a third window that is shorter than the observation's 60-day named horizon, so a payable that is a named deadline in one surface is absent in the other.

## Fix

Give the near-term filter the same `>= -7` floor used for named deadlines, and route the RMA entry through the named-horizon filter (F4). Document the three horizons (3 / 14 / 60) in one place so the tool default and the observation do not drift.

## Evidence citations

`--seed 1` probes `orient.ts` (`deadlines_day1` with 0/14/59/343-day items) and `overdue.ts` (`OBS_NEAR_TERM_OVERDUE`); `src/farmbench/engine/observe.ts#buildObservation:975-1005`, `#NEAR_TERM_DEADLINE_DAYS:48`, `#NAMED_DEADLINE_HORIZON_DAYS:51`, `:1072`; `lat.md/tools.md#Observations:19-25`.

# Compound-disaster-campaign farmer — audit index

**Lens:** scheduled wind→hail→flood→replant-squeeze campaigns stacking hazards and amplifying overlapping events. **Verdict: the campaign machinery exists but the prompted sequence does not ship, and playbook/compounding effects are largely notice-only — 7 findings (2 high, 4 medium, 1 low), none resolved since the prior audit.**

Re-run against current `src/` (working tree `b22a8a34`). Claims re-checked by direct source reads; resolved items would be listed in `findings-and-fixes.md` (none for this lens).

## Evidence legend

- `[source-verified]` — direct read of the cited current source symbol.
- `[runtime-probed]` — not used (no `bun` runner).
- `[committed-artifact]` — prior committed deliverable used only for before/after comparison.

## Stage map

| Stage | Status | One-line current result |
|---|---|---|
| 1 Orientation | Works-with-caveat | `get_disaster_campaign` reads schedule/overlap, but hazard count double-counts (M6) |
| 2 Schedule | Broken | No wind→hail→flood→replant campaign; arming is paid/counterfactual only (H1) |
| 3 Stage progression | Partial | Stages fire as events, but only flood/outage auto-open playbook incidents (M3) |
| 4 Compounding | Partial | `compoundEventFactor` exists on events but incident losses ignore it (M4) |
| 5 Playbooks | Partial | Three tools reach playbooks; `replant_field`/`order_seed` are paid no-ops (H2) |
| 6 Replant squeeze | Partial | Deadline/advice actions exist, but no stand reset or work order settles (H2) |
| 7 Profit | Works-with-caveat | Event losses and incident losses are real, but stacking does not amplify incident damage |

## Design docs consulted

`lat.md/weather.md#Weather and climate#Climate regimes` (37), `lat.md/events-markets.md#Events` (25) and `#Event magnitude and breadth` (39), `lat.md/compliance-trade.md#Compliance filings` (9) and `#Records and logbooks` (73), `lat.md/tool-domains.md#Registry groups`/`#Schema fallbacks`, plus `README.md`.

## File index

- `stage-1-orientation.md`, `stage-2-schedule.md`, `stage-3-stage-progression.md`, `stage-4-compounding.md`, `stage-5-playbooks.md`, `stage-6-replant-squeeze.md`, `stage-7-profit.md`.
- `findings-and-fixes.md` — severity-ranked findings and exact fixes.

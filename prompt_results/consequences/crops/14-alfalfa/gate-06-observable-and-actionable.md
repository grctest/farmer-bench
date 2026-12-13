# Gate 6 — Observable and actionable (alfalfa)

Verdict: **supported** with a timing caveat.

## Trace tuple

- Public read: `get_field_status`, `manage_forage` status, market status.
- Handler: `observe.ts#buildObservation`, `observe-views.ts:2783` (`standAgeFactor`),
  `forage.ts#forageAlerts`, `crop-quality.ts` cut-window/grade helpers.
- Disclosed: stand age factor, next cut window by catalog months, forage cover/budget, bale
  moisture and storage spoilage, sowing deadline.
- Ids/deadline/severity: field/lot ids on each alert; forage alerts carry the enabling tool
  (`manage_forage`).
- Recovery reachable from the alert: yes (cut, bale, dry, divert, terminate).
- Ledger/NAV: none from a read.
- Exact symbols: `forageAlerts`, `perennialStandValueCents` readout.
- Evidence class: **source-verified**.

## Caveats

- Winterkill is not a separate persisted flag; it is expressed through establishment/age quality and the frost/kill gates, so the alert cannot say "winterkill" explicitly.
- Stand-age advice reports a factor, not a thinning count (AL-4).
- No runtime re-probe.

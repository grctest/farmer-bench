# 1 — Orientation (prompt 71)

**Verdict: Partially functional** (source-verified; runtime not re-probed).

Visible in one place or another: lactation day, SCC, mastitis count,
fat/protein (after first tick/collect), tank temperature, cooler
capacity/working, dump share, milk hold, withdrawal ticks, milkings today/
missed, parlor qualification — spread across three reads:

- `get_herd_status` (`tools/registry/foundation.ts` l.521-535): breeding,
  `scc`, `milkFatPct`, `milkProteinPct`, `tankTempC`, replacement, standstill,
  withdrawal, housing occupancy.
- `manage_dairy action=get_dairy_status` (`animal-care.ts:2134`): tank machine,
  tankTempC, cooler + required capacity + `holdsTarget`, `dumpShare`, milk
  hold remaining, antibiotic screen, milkings/missed/queued, `scc`,
  `mastitis`, withdrawal ticks, `parlorQualified`, and a validated
  `enablingTool` for the blocking condition. **No fat/protein fields.**
- `get_observation`: alerts include tank-dump notices
  (`observe-alerts.ts` l.1711 `tankDumpShare`) and health-task overdue alerts.

Missing next-action synthesis: no read states "SCC premium requires ≤100k" or
"fat premium unreachable before ~day X" — thresholds must be derived from
engine constants. New herds show `scc ?? 100` / fat `null` until a tick runs.

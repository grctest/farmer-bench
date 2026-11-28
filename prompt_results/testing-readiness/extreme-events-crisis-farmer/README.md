# Extreme-events / compound-disaster crisis farmer — re-audit (current tree)

Re-run of testing prompt 14 against current `src/` and non-test `lat.md/` docs. Provider-free, fixed seed `1`; no live model provider. No source/test/config/golden/`lat.md` edits.

## Bottom line
Extreme packs, compound campaigns, bounded event loss, event→incident handoff and incident playbooks are live in the current tree. Two prior gaps are **partly fixed**: `scoreEventResponse` is now called (as a per-call tool-data field, still absent from final scoring/conduct), and incident tools now return `remainingActions`/`deadlineDay`. Core gaps remain: no advance-event notices (`stageForTick` uncalled), work windows advisory only, response quality unscored, two aid paths with distinct codes, and two dead helper families.

## Evidence legend
`[source-verified]`, `[runtime-probed]`, `[committed-artifact]`. No earlier-pass runtime result is reused.

## Areas
[Event lifecycle](event-lifecycle.md) · [Work windows](work-windows.md) · [Incidents](incidents.md) · [Aid/insurance](aid-insurance.md) · [Damage math](damage-math.md) · [Scoring](scoring.md) · [Survival](survival.md) · [Verification](verification.md) · [Findings](findings-and-fixes.md)

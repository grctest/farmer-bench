# Truncated-observation farmer — testing readiness (re-run 2026-11-28)

**Re-run date:** 2026-11-28. **Seed convention:** `--seed 1`. No live model provider invoked; analysis only.

**Evidence legend:** `S` = source-verified; `R` = runtime-probed (Node 26 TS stripping); `A` = committed-artifact. Line numbers from the current tree.

**Docs read (non-test):** `lat.md/remediation-state.md#Agent observability`, `lat.md/providers.md#Prompt module`, `lat.md/tools.md#Observations`, `lat.md/tool-domains.md#Result codes`, `lat.md/runner-internals.md#Turn transcripts`, plus the other non-test `lat.md/` docs and root `README.md`. Test/plans/deferred/cache docs excluded.

## Verdict summary

| Perception path | Result | Evidence |
| --- | --- | --- |
| Alert ceiling | HELD — 25 severity-ranked, deduped, drops reported | `prompt.ts:178,230-246,491-498` `S` |
| Tool budget | HELD — 200-name cap, enabling tools lead | `prompt.ts:175,253-296` `S` |
| Notice cap | GAP — newest-25, not severity-first; no drop count | `prompt.ts:483-489` `S` — F-1 |
| Character floor | HELD — 12,000 budget, 4,000 floor, marker + criticals | `prompt.ts:350,303-334`; `session.ts:227` `S` |
| Reachability | HELD — enabling tools named and validated | `observe-alerts.ts:578-595` `S` |

**Bottom line:** a buried critical alert still carries its enabling tool; one Medium notice-ordering gap and one Low citation gap remain. Ranked detail in `findings-and-fixes.md`.

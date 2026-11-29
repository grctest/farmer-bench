# Stage 11 — Failure modes and recovery

**Entity:** `fuel_tank` / `water_system` · **Verdict: Functional**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 1460 ticks. Evidence **source-verified**.

## Evidence matrix
| Failure | Guard / code | Class | Non-destructive? | Result |
|---|---|---|---|---|
| Below 5 L reserve | `machinery.ts:1232` stall | source-verified | yes | PASS |
| Overpriced elevator fill | premium gate in `machinery.ts` | source-verified | yes | PASS |
| Unclaimed morning delivery | scheduled id settlement | source-verified | yes | PASS |
| Frozen stock water | `livestock-tick.ts:287,402` | source-verified | yes | PASS |
| Flooded pump | `infrastructure-assets.ts:1320` | source-verified | yes | PASS |
| Double delivery claim | scheduled-id dedupe | source-verified | yes | PASS |
| Double sale | disposal removes asset | source-verified | yes | PASS |

**Recovery paths:** reduce work, bulk order, wait for morning, heat/rotate, repair, protect, re-list — all source-verified reachable.

**Gates:** `assertStateInvariants` conserves litres and blocks post-disposal supply; rejected operations leave levels/cash/inventory unchanged.

**Findings:** None.

**Scope:** no source/test/catalog/config/`lat.md/`/prompt/reference file modified; no sibling folder touched.

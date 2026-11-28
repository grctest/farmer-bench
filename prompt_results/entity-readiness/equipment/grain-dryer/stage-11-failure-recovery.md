# Stage 11 — Failure modes and recovery

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Functional** (no dryer-condition roll — GD-05 carries)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_storage action=dry_batch`, refuel, `service_automation`, `repair_structure` | source-verified |
| Rejection codes | no fuel (`automation-effects.ts:442`), overheat (`drying.ts:1053`), out-of-band calibration (`drying.ts:605-624`), full bin (`storage-logistics.ts:371`), burner fault (`dryerIsServiced:286`), duplicate batch stamp | source-verified |
| Recovery | refuel, cool, recalibrate, move grain, repair/service | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Each failure has a specific non-destructive code | cited gates | source-verified | Observable | PASS |
| Rejected batch posts no fuel/grade twice | batch stamp + invariant | source-verified | Settled | PASS |
| Wet-holding clock consistent across tick | `market-system.ts:302` | source-verified | Settled | PASS |
| Broken dryer cannot claim dried grain | `dryerIsServiced:286` | source-verified | Effective | PASS |
| Condition/hazard actually advances before failure | no dryer roll | source-verified | Effective | FAIL (GD-05) |

**Gates:** Exposed/Reachable/Executed PASS · Effective PARTIAL · Observable/Settled/Repeatable PASS.

**Findings:** GD-05 (carries).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

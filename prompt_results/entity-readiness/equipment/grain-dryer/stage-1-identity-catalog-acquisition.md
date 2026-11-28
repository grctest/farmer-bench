# Stage 1 — Identity, catalog and acquisition

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Mostly functional** (GD-02)

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Public tool / action | `manage_storage action=dry_batch`; automation `buy_automation` (`assetKind='grain_dryer_controller'`) | source-verified |
| Exposed / registration | `registry.ts#TOOL_REGISTRY:578`, `#providerVisibleTools:736`, `#exportToolSchemas:802`; `storageToolEntries` at `registry/storage.ts:1502` | source-verified |
| Reachable | `registry.ts#availableToolsForState:714`; opening `scenario.ts` | source-verified |
| Persisted state | `drying.ts#DryerState:36-38`; `state/types.ts:537-544`; `resolveDryer` (`storage.ts:262-275`) | source-verified |
| Controller | `automation-profiles.ts:125`; `automation-effects.ts:388-392,526` | source-verified |
| Invariant / ledger | `tick.ts:103`; `ledger.ts:141` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| One stable dryer ID / state seam | `drying.ts:36`, `state/types.ts:543` | source-verified | Exposed | PASS |
| Controller distinct automation option | `automation-profiles.ts:125`, `automation-effects.ts:388` | source-verified | Exposed | PASS |
| Acquisition/build debits cash + hours once | automation purchase handler + `postLedgerEntry` | source-verified | Settled | PASS |
| Provisional vs calibrated distinction visible | `state.dryer` vs `dryingFuelGalPerBuPerPoint:477` | source-verified | Observable | PARTIAL (GD-03) |
| Dryer is a catalog/structure asset | `scenario.ts:83-132` has no `grain_dryer` | source-verified | Exposed | FAIL (GD-02) |

**Gates:** Exposed PARTIAL · Reachable/Executed PASS · Observable PARTIAL · Settled PASS · Repeatable PARTIAL.

**Findings:** GD-02 (Medium).

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

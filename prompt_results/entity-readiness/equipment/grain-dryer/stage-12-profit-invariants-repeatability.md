# Stage 12 — Profit, invariants and repeatability

**Entity:** `grain_dryer` / `DryerState` · **Verdict: Technical partial / economic not verifiable**

**Persona basis:** seed none executed (runtime not re-probed); ruleset `standard`; opening `standard`; horizon 365 days / 4 phases / 1460 ticks. Evidence **source-verified**; no economic claim.

## Full trace
| Trace element | Source symbol / location | Class |
|---|---|---|
| Season clock / ledger / scoring / observation | `tick.ts:80`; `ledger.ts:141`; `scoring.ts:968`; `observe.ts:2377` | source-verified |
| Invariants | `invariants.ts` at `tick.ts:103` | source-verified |
| Cost/quality inputs (source-owned) | fuel `drying.ts:538`; `commercialDryingFeeCents` (`grain-handling.json`); heat `drying.ts:1053`; shrink/spoilage `storage-logistics.ts`; grade `crop-quality.ts:1863` | source-verified |

## Evidence matrix
| Claim | Symbol / line | Class | Gate | Result |
|---|---|---|---|---|
| Dryer, batches and fuel ledger entries survive tick/year | `runTick:80` + invariant + `scoreFarmRun` | source-verified | Settled | PASS |
| Guard paths fail safely (full bin, no fuel, overheat, broken dryer) | `storage.ts`, `automation-effects.ts:442`, `drying.ts:1053` | source-verified | Recoverable | PASS |
| Second-season calibration/weather/storage memory durable | `state.dryer` persisted + lot moisture | source-verified | Repeatable | PASS (source-only) |
| Fixed-seed 365-day run reaches terminal state | not probed | runtime-probed | Repeatable | NOT VERIFIED |
| Dryer profitability | not probed | runtime-probed | Economical | NOT VERIFIED |

**Gates:** Effective PARTIAL (GD-01/05) · other source gates PASS · Repeatable PASS (source) / not verified (runtime).

**Findings:** GD-01, GD-02, GD-05 carry. Technical support partial; economic viability **not verifiable** from source-only.

**Scope:** no source/test/catalog/config/`lat.md/` file modified; no sibling folder touched.

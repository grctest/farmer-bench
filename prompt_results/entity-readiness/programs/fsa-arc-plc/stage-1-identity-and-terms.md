# Stage 1 — Identity and terms (`arc_plc`)

**Verdict: Partially functional.** The program is `arc_plc` and all published constants are state-derived in the engine, but the agent-facing `get_programs` does not publish them (FA-03) and the ARC price authority is caller-supplied (FA-01). Evidence: **source-verified**; no runtime probe.

## Persona frame

Seed `1`, `standard` ruleset, default opening scenario, 365-day horizon. Recorded for comparability; no run executed.

## Claim / evidence matrix

| Claim | Source symbol | Evidence class | Gate |
|---|---|---|---|
| Program id is `arc_plc`; election key is `arc_plc:<ARC\|PLC>:<crop>` | `engine/programs.ts#arcPlcElection:66-75`, `#fsaEligibilityForState:1058-1061`; `tools/registry/programs.ts#apply_grant:1275` | source-verified | Exposed, Executed |
| AGI ceiling = 90,000,000c is a live gate | `programs.ts#FSA_AGI_CEILING_CENTS:321`, `#fsaEligibility:375-377` | source-verified | Effective (basis proxy: FA-07) |
| Payment limit = 12,500,000c is a live cap | `programs.ts#FSA_PAYMENT_LIMIT_CENTS:319`, `#plcPaymentCents:399,411`, `#arcPaymentCents:430,442` | source-verified | Effective but per-crop (FA-02) |
| Base-acre factor = 85% is applied to both ARC and PLC | `programs.ts#FSA_BASE_ACRE_FACTOR_PCT:327`, `#plcPaymentCents:405-410`, `#arcPaymentCents:439-441` | source-verified | Effective |
| Enrolment deadline day 30 (or day 345 in the Sep 16–Dec 11 signup window) | `programs.ts#FSA_ENROLMENT_DEADLINE_DAY:123` = `calibrated-finance.ts#FSA_DEADLINE_BASIS_DAY:320`; `fsaSignupOpen:298-306`; `fsaElectionDayFor:146-185` | source-verified | Effective |
| Published reference prices are state-derived | `calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS:278-283`; `programs.ts#FSA_PLC_REFERENCE_CENTS:307-308`; `tools/registry/programs.ts#ARC_PLC_REFERENCE_CENTS:192-193` | source-verified | Effective for PLC/readout |
| Constants are **not** disclosed by `get_programs` | `tools/registry/observe.ts#get_programs:1378-1410` (no `agiCeilingCents`/`paymentLimitCents`/`baseAcreFactorPct`) | source-verified | **fail (FA-03)** |
| ARC price has no state authority | `tools/registry/finance-filings.ts#record_arc_benchmark:243-245`; `programs.ts#recordArcBenchmark:1457-1475` | source-verified | **fail (FA-01)** |

## Complete trace

- **Public tool / action & exact schema.** `get_programs` (`observe.ts:1304`, domain `observe`, action `get_programs`, phase `*`, generated/read-only schema; description at `:1308-1309`) is the identity/terms read. `record_arc_benchmark` (`finance-filings.ts:207`, domain `finance`, action `record_arc_benchmark`, phase `M/A/E`, generated schema; committed-artifact key set includes `crop`, `yields`, `yieldsBuPerAcre`, `price`, `priceCentsPerBu`). `apply_grant` (`programs.ts:506`, domain `programs`, action `apply`, phase `M/A/E`, hand-written `schemaWithExtraArgs('apply_grant','programs',{approved,strict})` at `:512-515`, which merges generated keys plus the two extras).
- **Registration / availability predicate.** All three are single-registered (name grep); `registry.ts#TOOL_REGISTRY:844-905` builds the immutable catalog and `TOOL_BY_NAME:908-917` throws on duplicate names. `providerVisibleTools:968-970` admits them (`placeholder !== true`, `agentSafe !== false`); `availableToolsForState:1054-1088` exposes them with no additional predicate beyond phase (`M/A/E` mutations, `*` read).
- **Handler.** `get_programs.invoke` (`observe.ts:1310-1411`) derives `fsaPrograms` from applications that start with `arc_plc:` (`:1316-1329`), calls `fsaEligibilityForState` and `fsaPaymentReadout` per crop (`:1331-1333`), and emits deadlines (`:1346-1362`). It publishes **no named constants** (`:1378-1410`).
- **Engine mutation.** None at this stage. `recordArcBenchmark` (referenced for the price authority) writes `programsState.funds['fsa_arc_benchmark_<crop>']` and `arc_base:` application keys (`programs.ts:1480-1493`).
- **Scheduler / Night caller.** Not applicable at Stage 1; payment runs at Night (Stage 5).
- **Persisted state & invariants.** Constants are module-level values in `programs.ts` and `calibrated-finance.ts`; no per-run state. `programsState.funds`/`applications` carry benchmark state; `ledger.ts` generic posting/once-key invariants (`:470-479`) are the only structural guards found — there is no FSA-specific invariant.
- **Observation / alert.** `get_programs` is the only program read; `buildObservation` (`observe.ts:4013+`) has no FSA identity/terms slice (FA-06).
- **Ledger / NAV settlement.** None at this stage.
- **Exact source symbols.** `programs.ts#arcPlcElection`, `#FSA_AGI_CEILING_CENTS`, `#FSA_PAYMENT_LIMIT_CENTS`, `#FSA_BASE_ACRE_FACTOR_PCT`, `#FSA_ENROLMENT_DEADLINE_DAY`; `calibrated-finance.ts#FSA_CALIBRATED_REFERENCE_CENTS`, `#FSA_DEADLINE_BASIS_DAY`, `#fsaSignupOpen`; `observe.ts#get_programs`; `finance-filings.ts#record_arc_benchmark`.
- **Evidence class.** Source-verified for all rows; committed-artifact only for the declared provider key set.

## Gates

- **Exposed / Reachable:** pass — tools are single-registered, phase-visible and predicate-free.
- **Executed / Effective:** partial — constants are live in engine computation, but terms are hidden from the agent (FA-03) and the ARC price is caller-controlled (FA-01).
- **Observable / recoverable:** fail for terms disclosure (FA-03).
- **Settled / durable:** not applicable.
- **Repeatable / economical:** not verifiable (no run; see Stage 8).

Open findings on this stage: FA-01 (High), FA-02 (High), FA-03 (Medium), FA-07 (Low). Fixes and regressions in `findings-and-fixes.md`.

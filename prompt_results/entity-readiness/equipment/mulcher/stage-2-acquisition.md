# Stage 2 — Acquisition: cash, lease and used condition (Mulcher)

Verdict: **Partially functional (source-only)**. Runtime behaviour is **not re-probed**; this document records the code path that would execute, not an observed dispatcher run.

Persona recorded for all evidence: seed `42`, ruleset `standard`, shipped default opening farm, horizon one 365-day crop year (1,460 ticks). No fixed-seed public-dispatcher probe, `bun test`, full check chain or live provider was run in this re-run. Runtime behaviour is marked **not re-probed**; no profitability is inferred from seed 1 or the scripted reference.

**Evidence classes** — **source-verified**: read directly from current `src/`/`lat.md/` at re-audit time (2026-11-28). **source-derived**: deterministic arithmetic over current source literals (can prove impossibility, never runtime success). **committed-artifact**: dated repo artifact (catalog data, README/CHANGELOG/lat.md), not proof of today's behaviour. **runtime-probed**: executed by this auditor — **none in this audit**. **historical**: stale prior-audit content, replaced here after re-verification.

## Complete trace

- **Public tool / exact schema:** `buy_machine`, `lease_machine`, `sell_machine` — schema {equipmentId/equipment_id, used, machineId/machine_id, financed, optionIds, recommendationId(handler-only), ...closed fallback key set}
- **Registration & availability predicate:** `machineryToolEntries`; provider-visible; phase M/A/E; availability needs cash + owner hours
- **Handler:** buy `:820-1264`, lease `:1690+`, sell/auction handlers
- **Engine mutation:** `engine/equipment-acquisition.ts#buyMachine` (`:53`), `postLedgerEntry` debit equipment / credit cash, stamp condition/hours/lease
- **Scheduler / Night caller:** n/a (synchronous acquisition)
- **Persisted state & invariants:** `state.machinery.machines`, `state.ledger`; `assertStateInvariants` post-invoke at `dispatcher.ts:1579`
- **Observation / alert:** status readout shows delivered/availableDay/lead
- **Ledger / NAV settlement:** `postLedgerEntry` posts cash/equipment once; `scoreFarmRun` counts asset
- **Exact source symbols:** `equipment-acquisition.ts#buyMachine`, `#leaseMachineCostCents`, `registry/machinery.ts#machineryToolEntries`, `ledger.ts#postLedgerEntry`
- **Entity-specific reality at this stage:** No entity-specific deviation re-verified at this stage; the shared machinery loop applies.

## Evidence matrix

| Gate | Current-source determination | Evidence class |
|---|---|---|
| Exposed | exactly one registry entry, provider-visible, correct phase/domain | source-verified |
| Reachable | prerequisites, cash/capacity and enabling tools are state-derived | source-verified |
| Executed | code path traced through handler → engine → scheduler | source-verified (runtime not re-probed) |
| Effective | intended crop/economic/risk variable is mutated from persisted truth | source-verified |
| Observable & recoverable | status/observation discloses state and next enabling tool; refusals non-destructive | source-verified |
| Settled & durable | ledger/NAV post once; invariants hold post-invoke and across ticks | source-verified |
| Repeatable & economical | second-cycle persistence is structural; no single seed proves profitability | source-derived / not re-probed |

## Findings open at this stage

### MULCHER-S2 — Medium: Used purchase stamps the used price as the full-condition basis, causing a large immediate NAV discount

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`registry/machinery.ts:1127-1129` sets `fullConditionValueCents` to `used_price_cents` for a used unit and `:1133-1152` books `realisticResaleValueCents` at condition 58 / 2,000 h. Source-derived arithmetic, not a runtime probe; the documented intent at `:1130-1132` does not remove the NAV-vs-cash wedge.

**Fix:** Stamp `fullConditionValueCents` from the catalog new-unit basis at `src/farmbench/tools/registry/machinery.ts:1127-1129`; keep `purchaseCostCents` as negotiated cash.

- **Positive regression:** A used purchase posts cash once and a resale quote consistent with the curve.
- **Negative regression:** A used purchase cannot post a resale above cash once condition/hours/haircut apply.

### COMMON-01 — Medium: A second purchase of the same equipment id is not refused

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`buy_machine` refuses a repeat `machineId` (`DUPLICATE_MACHINE`, `src/farmbench/tools/registry/machinery.ts:913-917`) and dedupes only `milking_parlor` (`DUPLICATE_EQUIPMENT`, `:918-929`). A second order for this equipment id mints a fresh id and debits cash again. The prompt's 'refuses a second purchase' expectation is not met. Re-verified source-verified.

**Fix:** Generalise the `DUPLICATE_EQUIPMENT` branch in `buy_machine` (`src/farmbench/tools/registry/machinery.ts:918-929`) to any `equipmentId`, keeping `enablingTool: 'sell_machine'`; preserve the used/new distinction only if a second used unit is intentionally legal.

- **Positive regression:** Buy one unit (OK, one owned machine, one debit); rebuy the same id -> DUPLICATE_EQUIPMENT with unchanged cash and machine count.
- **Negative regression:** Buy a different id -> OK; sell then rebuy -> OK (single asset each time).

### COMMON-06 — Medium: `recommendationId` on `buy_machine` is handler-only, absent from the closed provider schema

**Evidence:** source-verified. **Status:** open (re-verified against current source).

`buy_machine` reads and validates `recommendationId` (`registry/machinery.ts:959-1005`: unknown, stale, mismatched), but the closed fallback key list for `buy_machine` in `src/farmbench/tools/input-schema-fallbacks.json` still omits both `recommendationId` and `recommendation_id`. `exportToolSchemas` publishes that closed set, so a provider-driven call cannot reach the advice-consumption path. Re-verified source-verified.

**Fix:** Add `recommendationId` and its snake_case alias to the `buy_machine` key list in `src/farmbench/tools/input-schema-fallbacks.json` and regenerate the schema manifest.

- **Positive regression:** Provider call with a fresh matching persisted recommendation id -> passes validation, debits once, returns recommendationConsumed.
- **Negative regression:** Stale or mismatched id -> STALE_ADVICE / VALIDATION_ERROR with no cash debit.


## Non-claims

No dispatcher execution, fixed-seed profitability, or cross-season run is claimed for this stage.

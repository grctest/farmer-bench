# Stage 2 — Elections

Persona action: compare `get_tax_forms` what-if inputs with `taxElectionState`
and `CALIBRATED_TAX`; call `set_tax_election` / `file_tax_return` with
`expensingLimitCents`, `assetCostCents` and deduction aliases; choose asset
class and expense-versus-depreciate treatment deliberately.

Public tools: `get_tax_forms` (`*`), `set_tax_election` (`M/A/E`, order 23.5),
`file_tax_return` (`M/A/E`, order 24).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS (schema) | One `set_tax_election` entry (`finance-tax.ts:105–156`), domain `finance`, action `set_tax_election`, phase `M/A/E`, generated closed schema from `fallbackInputSchema` (`registry.ts:435–465`); `assetClass`, `assetCostCents`, `expensingLimitCents` reach the provider because they are in the description/COMMON keys and the handler reads them. No shadow tax registration. **source-verified** |
| Reachable | PASS | No `available`/`prerequisite` gate; only phase `M/A/E`. Handler requires no cash, basis or inventory to be *called* (rejections are returned, not gate-hidden). **source-verified** |
| Executed | FAIL for rejection paths | `applyTaxElection` returns `NO_BASIS`, `INVALID_ASSET_CLASS`, `ALREADY_ELECTED`, `UNSUPPORTED_ELECTION` (`tax.ts:290–377`); `set_tax_election` forwards them verbatim (`finance-tax.ts:132–142`). None is registered in `tool-codes.ts#TOOL_RESULT_CODE_LITERALS` or `DOMAIN_REJECTION_CODES`; `dispatcher.ts:1575–1588` converts an unregistered code into `HARNESS_ERROR` and records a harness fault. **source-verified** — finding TAX-05 |
| Effective | FAIL (partial) | `applyTaxElection` only appends `tax_election:<year>:<class>` to `programsState.applications` (`tax.ts:336–368`). It changes `recordedTaxElectionAssetClass` → `taxElectionState` useful life (7 vs 10 years), so asset class does change the derived deduction. But caller `expensingLimitCents` and `assetCostCents` are echoed in `ignoredArgs` (`tax.ts:315–322`) and never influence the election; there is no public mutation to choose expense-versus-depreciate or an asset cost. **source-verified** — finding TAX-01 |
| Observable & recoverable | FAIL for failures | A rejected election produces a harness fault, not a domain `rejected` envelope with a named enabling tool. `get_tax_forms` what-if changes `election`/`depreciationCents` but not `form`/`taxDueCents` (which use the recorded class), so what-if is internally inconsistent. **source-verified** — TAX-05, TAX-11 |
| Settled & durable | PASS (for an accepted election) | Marker persists on `programsState.applications`, survives snapshot/parse and is once-per-year guarded by `applications.some(entry.startsWith('tax_election:<year>:'))` (`tax.ts:338–344`). Invariants validate `programsState` bounded state (`state/invariants-extra.ts`). **source-verified** |
| Repeatable & economical | N/A within horizon | One election per crop year; a 365-day horizon contains one crop year, so a second election is not reachable in this benchmark. **source-verified** |

## Complete trace

| Item | Detail | Evidence class |
|---|---|---|
| Public tool / action / schema | `set_tax_election` reads `assetClass`, `expensingLimitCents`, `assetCostCents` via `stringArg`/`numberArg` (`finance-tax.ts:114–131`); `get_tax_forms` what-if accepts `assetClass`, `expensingLimitCents`, `assetCostCents`, `rateBps` (`finance-filings.ts:88–124`) | source-verified |
| Registration / availability | `financeTaxToolEntries` order 23.5, `financeFilingsToolEntries` order 24.5; spread once into `financeToolEntries` (`finance.ts:733–735`) then `TOOL_REGISTRY` | source-verified |
| Handler | `applyTaxElection(state, state.clock, {...})`; rejection forwards `result.code`; success returns `election` + `ignoredArgs` | source-verified |
| Engine mutation | Accepted: append one `TAX_ELECTION_PREFIX` application marker, nothing else. No ledger posting, no basis mutation. **source-verified** |
| Scheduler / Night caller | `recordedTaxElectionAssetClass` is read by `taxElectionState`, which feeds `postTaxDepreciationNight` (`tax.ts:593`, called from `financial-lifecycle.ts:394`) and `stateDerivedTaxPosition` (`tax.ts:404`, called by `file_tax_return`). **source-verified** |
| Persisted state & invariants | `programsState.applications` marker `tax_election:<year>:<class>`; `recordedTaxElectionAssetClass` reads the latest valid marker (`tax.ts:168–180`); once-per-year guard at `tax.ts:338–344` | source-verified |
| Observation | `get_tax_forms` publishes `election`, `validation.violations`, `ignoredArgs`, `depreciationSchedule`; `get_tax_status` publishes the state-derived position | source-verified |
| Ledger / NAV | Election itself posts no ledger entry; the downstream depreciation pass posts a balanced `losses`/`equipment` entry once per year (`tax.ts:600–608`) and NAV reads the resulting `equipment` balance | source-verified |
| Exact symbols | `CALIBRATED_TAX` `calibrated-finance.ts:427`; `TaxAssetClass` `tax.ts:24`; `#taxElectionState` `tax.ts:182`; `#validateTaxElection` `tax.ts:232`; `#applyTaxElection` `tax.ts:305`; `#recordedTaxElectionAssetClass` `tax.ts:168`; `#postTaxDepreciationNight` `tax.ts:585`; `tool-codes.ts#TOOL_RESULT_CODE_LITERALS` 135; `dispatcher.ts#invokeToolCore` 1575 | source-verified |

## Arithmetic note (source-derived)

With recorded basis `B`, the derived election yields
`expensing = min(B, 122,000,000c)` until the 305,000,000c phase-out, then
`cap − (B − threshold)`; bonus = 40% of `B − expensing` in tax year 2025;
straight-line remainder over the elected life (`machinery:7`, `grain_bin:10`,
`single_purpose_structure:10`). The *asset class* lever can therefore change
the current-year deduction; the *expense-versus-depreciate* lever is fixed by
the `min(B, cap)` rule and cannot be overridden by any public argument.
This proves the missing election, not a dispatcher success. **source-verified**.

## Stage verdict

**Partially functional.** An accepted election is live, durable and feeds
depreciation; the rejection surface is broken (TAX-05) and the core persona
lever — choosing expense versus depreciation or an asset cost — does not exist
(TAX-01). No runtime probe was performed.

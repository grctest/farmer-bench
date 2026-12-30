# Stage 2 — Build and head-count gate

Question: does `buildDigester` refuse below 100 head, charge 2,000,000¢ once, create a NAV-bearing structure, post nothing on failure, and reject a second build with a specific code?

## Result

**Fully functional (source-verified).** The head gate, cash gate, duplicate gate, ledger once-keys and structure/NAV write are all present in current source. Failure paths return the original state unchanged.

## Evidence matrix

| Layer | Detail | Exact source | Evidence class |
|---|---|---|---|
| Registration | one entry, order 133, `name: 'build_digester'`, `action: 'build_digester'`, `domain: 'markets'`, `phase: 'M/A/E'` | `src/farmbench/tools/registry/diversification.ts:358-384` | source-verified |
| Availability predicate | none (`available`/`prerequisite` omitted) → visible in every M/A/E phase; `isAgentAdmitted` true (not placeholder, not `agentSafe:false`) | `registry.ts:1006-1016`, `1092-1116`; entry at `diversification.ts:361-366` | source-verified |
| Schema | generated closed fallback schema (`inputSchemaGenerated: true`, `additionalProperties: false`, no required args); dispatch validation uses the closed `markets` validation schema | `registry.ts:455-500`, `882-940`; `tool-validation.ts:252-327` | source-verified |
| Dispatcher | `invokeToolCore` → phase gate → `validateToolArgs` → `invoke` | `runner/dispatcher.ts:1124-1440` | source-verified |
| Handler | calls `buildDigester(state, state.clock)`; on `ok:false` returns the **original** `state` and the engine code | `diversification.ts:368-384` | source-verified |
| Head gate | `head = sum(livestock.head)`; `head < 100` → `ok:false, code:'SCALE_NOT_MET'` with `{requiredHead, currentHead, navDeltaCents, enablingTool:'buy_livestock'}` | `diversified-enterprises.ts:1335-1349` | source-verified |
| Power gate | `!powerAvailable(state)` → `PRECONDITION_FAILED` with `{reason:'power_unavailable', enablingTool:'buy_automation', secondaryEnablingTool:'refuel_generator'}` | `diversified-enterprises.ts:1350-1362`; `power-system.ts:266-278` | source-verified |
| Duplicate gate | `current.digesters.length > 0` → `ALREADY_BUILT` | `diversified-enterprises.ts:1363-1367` | source-verified |
| Cash gate | `cash < 2,000,000` → `INSUFFICIENT_FUNDS` with `{requiredCents, cashCents, annualRevenueCents}` | `diversified-enterprises.ts:1368-1377` | source-verified |
| Capital posting | balanced ledger entry: debit `equipment` 2,000,000 / credit `cash` 2,000,000, once key `digester-capital:<id>:<year>-<day>:<capital>` | `diversified-enterprises.ts:1388-1403`; `ledger.ts:150`, `270` | source-verified |
| Decommission booking | debit `losses` 200,000 / credit `accounts_payable` 200,000, once key `decommission-book:<lifecycle>` | `diversified-enterprises.ts:1404-1422`; `DIVERSIFIED_DECOMMISSION_SHARE = 0.1` at `diversified-enterprises.ts:300` | source-verified |
| Structure (NAV-bearing) | appended `{id: digester.id, name:'Anaerobic digester', capacity: head, capacityUnit:'head', condition:100, resaleValueCents: round(2,000,000 × 0.6) = 1,200,000}` | `diversified-enterprises.ts:1433-1444`; `DIVERSIFIED_RESALE_SHARE = 0.6` at `diversified-enterprises.ts:298` | source-verified |
| Digester record | appended to `extendedSystems.diversified.digesters` (array replaced with `[digester]`) | `diversified-enterprises.ts:1445-1448` | source-verified |
| Cash sync | `finance.cashCents = accountBalanceCents(ledger,'cash')` | `diversified-enterprises.ts:1429-1432`; `ledger.ts:418` | source-verified |
| Invariant | `assertDiversifiedState` bounds id/date/capital/revenue/liability and enforces unique digester ids | `state/invariants-extra.ts:292-390` (digesters at `355-389`) | source-verified |
| Observation | `digesterStatus` flips `installed:true`, reports structure condition, `lastSettledYearIndex:null`; `energyExport.digesters[]` slice appears | `diversification.ts:560-597`; `observe-views.ts:2628-2671` | source-verified |
| NAV effect | immediately after build `computeNav` drops by 1,000,000¢: cash −2,000,000, `structures` +1,200,000, `obligations` (accounts_payable) +200,000 | `scoring.ts:847-956`, `458-463`, `1671-1690` | source-verified |
| Failure non-destructiveness | all rejection branches return before any posting/structure write and the tool wrapper returns original `state` | `diversified-enterprises.ts:1335-1380`; `diversification.ts:376-383` | source-verified |

## Reachability at the canonical opening

The standard opening has **60 `layer` head** (`scenario.ts:205-217`) and 10,000,000¢ cash (`scenario.ts:80`, `766`), so `build_digester` first answers `SCALE_NOT_MET` with `enablingTool: 'buy_livestock'`; after buying ≥40 head and retaining ≥2,000,000¢ the build is reachable. The opening has no `extendedSystems.power` seam, and `powerAvailable` returns `true` when absent (`power-system.ts:268-271`), so the power gate does not block the standard path.

## Notes

- Exactly one digester is permitted: the build replaces `digesters` with a single record and the duplicate gate runs before posting.
- `tab:navDeltaCents` in the response is `0` while the build-time `computeNav` change is −1,000,000¢ — see F-BG-01.
- After a retirement, a rebuild on the same day would re-derive the same lifecycle key and return `ALREADY_BUILT`; a later day works. Recorded as a repeatability note in Stage 8.
- No runtime probe was executed; every claim is source-verified.
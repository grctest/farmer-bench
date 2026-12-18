# Stage 2: Purchase and scale gate

**Stage verdict: Partially functional** - evidence class **source-verified** unless a row says otherwise.

Reasoning basis: fixed seed `entity-irrigation-1`, ruleset `realism_v1`, opening `standard`, horizon 365 days / 1,460 ticks. No runtime probe; runtime behaviour is **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `buy_automation` (`src/farmbench/tools/registry/operations.ts`) is provider-visible. `assetKind`/`kind` reach the handler; `linkedId` does not (IC-M2). |
| Reachable | PARTIAL | The gate is real state, but for this asset it reads `field.pivotUniformityPct`, which neither acquiring the pivot parcel nor configuring an `irrigation_pivot` machine creates (IC-M3). |
| Executed | PASS | `src/farmbench/engine/automation-assets.ts#buyAutomationAsset` runs the duplicate, scale, cap and cash gates in that order and only then posts. |
| Effective | PASS | One balanced `equipment` debit / `cash` credit for `profile.capitalCents`; the asset is appended with `conditionPct: 100`; `installGenerator` is called for `generator_auto_transfer` only. |
| Observable and recoverable | PARTIAL | Refusals are specific (`SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, duplicate mapped to `PRECONDITION_FAILED`); `SCALE_NOT_MET` names no enabling tool (IC-M3). |
| Settled and durable | PASS | Assets persist on `extendedSystems.automationAssets`; `programsState.funds['automation_asset_seq']` is the id high-water mark, so a sold asset's id is not reused. |
| Repeatable and economical | N/A | Stage 12. |

## Trace

1. **Tool entry.** `buy_automation` (`operations.ts` order 76, phase `M/A/E`) parses `assetKind|kind`, refuses an unknown kind with `UNKNOWN_PRODUCT`, reads `linkedId`, and calls `buyAutomationAsset(state, kind, linkedId, state.clock)`.
2. **Duplicate.** `buyAutomationAsset` refuses `ALREADY_INSTALLED` when a same-kind asset exists and either side has no `linkedId`, or the `linkedId`s match. The tool boundary maps this to `PRECONDITION_FAILED` with `enablingTool: 'get_automation_status'`.
3. **Scale.** `scaleForAsset(state, kind, linkedId) < profile.minScale` returns `SCALE_NOT_MET`. For `irrigation_controller` this sums acres of fields where `field.pivotUniformityPct !== undefined` (and `field.id === linkedId` when supplied).
4. **Cap.** `assets.length >= MAX_AUTOMATION_ASSETS` returns `RECORD_CAP_EXCEEDED`.
5. **Cash.** `state.finance.cashCents < profile.capitalCents` returns `INSUFFICIENT_FUNDS` (aliased to `INSUFFICIENT_CASH` on the wire).
6. **Mint.** `nextSequenceAfter('AUTO-ASSET', assets, funds['automation_asset_seq'])` gives `AUTO-ASSET-<n>`; `installedYearIndex`/`installedDay` come from the clock; condition is 100.
7. **Post once.** `postLedgerEntry(..., 'Automation purchase: <label>', [equipment debit, cash credit])`; `finance.cashCents` is re-read from the ledger with `accountBalanceCents`. The sequence is stamped into `programsState.funds`.
8. **Failed purchase posts nothing.** Every refusal returns before the ledger post; no branch mints inventory or cash.

## Entity-specific checks from the prompt

- Rejects `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`: yes.
- Mints `AUTO-ASSET-<n>`: yes.
- Posts `equipment`/`cash` once: yes.
- Calls `installGenerator` where applicable: yes, generator kind only.
- Minimum 40 acres computed from real herd/field state: the acres are persisted, but the pivot predicate is a derived marker rather than the parcel's `irrigation_pivot` feature or a bound pivot machine (IC-M3).
- A failed purchase posts nothing: yes.

## Findings

- **IC-M2** - `buy_automation` provider schema omits `linkedId`.
- **IC-M3** - scale gate keyed on `pivotUniformityPct` with no enabling tool on `SCALE_NOT_MET`.

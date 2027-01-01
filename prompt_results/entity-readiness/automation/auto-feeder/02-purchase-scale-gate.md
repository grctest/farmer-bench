# 2. Purchase and scale gate

## Scope

`buy_automation` → `buyAutomationAsset`: scale gate, cap, cash, id minting,
single ledger posting, failed-purchase rollback, and generator install
separation.

## Source trace

Tool: `buy_automation` (`src/farmbench/tools/registry/operations.ts`, order 76,
phase `M/A/E`). Schema is the generated closed fallback:
`action, assetKind, kind, linkedId` (no price, quantity or scale argument).
Handler resolves `kind` through `isAutomationAssetKind` (unknown →
`UNKNOWN_PRODUCT`), then delegates to
`src/farmbench/engine/automation-assets.ts#buyAutomationAsset(state, kind,
linkedId, clock)`.

`buyAutomationAsset` gates in this order before touching the ledger:

1. `profile === undefined` → `UNKNOWN_PRODUCT`.
2. `kind === 'auto_feeder'` and `linkedId` empty → `VALIDATION_ERROR` (a
   feeder serves exactly one herd).
3. Non-empty `linkedId` must name an existing herd/field → `UNKNOWN_ID`.
4. Duplicate same kind (or same link) → `ALREADY_INSTALLED`; the tool boundary
   maps this to `PRECONDITION_FAILED` with `data.reason =
   'ALREADY_INSTALLED'`.
5. `scaleForAsset(state, kind, linkedId) < profile.minScale` →
   `SCALE_NOT_MET` (40 head for `auto_feeder`, counted from the linked herd's
   persisted `head`).
6. `assets.length >= MAX_AUTOMATION_ASSETS` → `RECORD_CAP_EXCEEDED` (20).
7. `state.finance.cashCents < profile.capitalCents` → `INSUFFICIENT_FUNDS`.

Only after all seven pass:

- Sequence id: `nextSequenceAfter('AUTO-ASSET', assets,
  programsState.funds.automation_asset_seq)` → `AUTO-ASSET-<n>`, with the
  high-water mark persisted in `programsState.funds` so a sold id is never
  reused.
- One balanced ledger entry: debit `equipment` 2,500,000, credit `cash`
  2,500,000, made through `postLedgerEntry`; `finance.cashCents` is re-derived
  from `accountBalanceCents(ledger, 'cash')`.
- Asset record appended with `installedYearIndex`, `installedDay`,
  `conditionPct: 100`, `linkedId`.
- Only `generator_auto_transfer` calls `installGenerator`; `auto_feeder`
  gets no power state from purchase.

Refusal payloads: `SCALE_NOT_MET` returns `currentScale`, `minScale`,
`scaleBasis`, `capitalCents`, `annualMaintenanceCents`, `powerKw` and
`enablingTool` (`borrow_operating_line` for cash, `sell_automation` for the cap,
otherwise `get_automation_status`).

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| 40-head gate is derived from live herd state | source-verified | `automation-assets.ts#scaleForAsset`, `#scaleFor` |
| Cap / cash / duplicate refusals precede any posting | source-verified | `automation-assets.ts#buyAutomationAsset` |
| Failed purchase posts nothing | source-verified | `postLedgerEntry` call sits after every refusal return |
| Id is `AUTO-ASSET-<n>` with a persisted high-water mark | source-verified | `core/ids.ts#nextSequenceAfter`; `buyAutomationAsset` |
| Exactly one `equipment`/`cash` posting | source-verified | `buyAutomationAsset` ledger block |
| Generator purchase installs the generator seam only for that kind | source-verified | `buyAutomationAsset` return; `power-system.ts#installGenerator` |
| Refusal paths are specific and non-destructive | source-verified | `operations.ts` `buy_automation` handler |

## Judgement

**Pass for `auto_feeder`.** A valid 40+ head purchase mints
`AUTO-ASSET-<n>` and posts the 2.5 M¢ capital exactly once; every failure
returns before the ledger is touched. One Low gap: omitting `linkedId` returns a
generic `VALIDATION_ERROR` with `enablingTool: 'get_automation_status'` instead
of saying that an `auto_feeder` requires `linkedId` (AF-L4). A farm without a
herd cannot reach the `SCALE_NOT_MET` path for `auto_feeder` because the
herd-binding check runs first.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional; Low refusal-message gap (AF-L4)

**Post-remediation (2026-12-30):** AF-L4 implemented — a missing `linkedId`
returns `VALIDATION_ERROR` with `reason: HERD_REQUIRED`, `requiredArg:
linkedId` and `enablingTool: get_herd_status`. Verified by
`tests/unit/engine/auto-feeder-readiness.test.ts`.

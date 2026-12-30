# 2. Purchase and scale gate

## Scope

`buy_automation` → `buyAutomationAsset`: confirm the 60-head scale gate,
20-asset cap, cash gate, id allocation, single ledger posting and atomic
failure behaviour.

## Source trace

- **Public tool/action:** `buy_automation` (`action: buy_automation`),
  `operations` domain, phase `M/A/E`, order 76
  (`src/farmbench/tools/registry/operations.ts:767`). Generated closed schema
  admits `assetKind`, `kind`, `linkedId` and `action`
  (`src/farmbench/tools/input-schema-fallbacks.json` → `fallbackArgKeysFor`).
  No caller supplies a price, head count or scale value.
- **Availability:** no `available`/`prerequisite` predicate; reachable from any
  state in M/A/E.
- **Handler:** reads `assetKind`/`kind` (`stringArgAny`) and optional `linkedId`;
  rejects an unknown kind with `UNKNOWN_PRODUCT` before touching state; calls
  `buyAutomationAsset(state, kind, linkedId, state.clock)` and echoes the
  profile's capital, maintenance, power and residual-labour figures on both
  success and refusal.
- **Engine:** `buyAutomationAsset`
  (`src/farmbench/engine/automation-assets.ts:152`). Refusal checks in order:
  invalid `linkedId` (`UNKNOWN_ID`), same-kind / same-link duplicate
  (`ALREADY_INSTALLED`), `scaleForAsset(state, kind, linkedId) < profile.minScale`
  (`SCALE_NOT_MET`), `assets.length >= MAX_AUTOMATION_ASSETS`
  (`RECORD_CAP_EXCEEDED`), `cashCents < capitalCents` (`INSUFFICIENT_FUNDS`).
  The handler maps `ALREADY_INSTALLED` to the registered `PRECONDITION_FAILED`
  code and exposes the original reason in `data.reason`.
- **Success path:** allocates `AUTO-ASSET-<n>` via `nextSequenceAfter` with the
  `automation_asset_seq` high-water stamp in `programsState.funds`, appends the
  asset with `conditionPct: 100`, posts a balanced
  debit `equipment` / credit `cash` entry for 4,000,000¢ once, and recomputes
  `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`. Mid-year
  maintenance is not posted at purchase; `chargeAutomationAnnualMaintenance`
  pro-rates the first charge at the next Night.
- **Generator hook:** `installGenerator` is called only for
  `generator_auto_transfer`; it is not applicable to `auto_scraper` (the
  scraper draws 2 kW but installs no backup capacity).
- **Invariant:** `assertLeverageState` re-checks the 20-asset cap and each
  asset's kind, condition and install date on every tick/snapshot.

## Evidence matrix

| Claim | Evidence | Anchor |
|---|---|---|
| `buy_automation` is a single live tool, phase `M/A/E`, closed schema | source-verified | `operations.ts:767`; `input-schema-fallbacks.json` |
| Unknown kinds refused before state change | source-verified | `buyAutomationAsset` `UNKNOWN_PRODUCT` branch |
| Unknown `linkedId` refused | source-verified | `buyAutomationAsset` `UNKNOWN_ID` branch |
| Duplicate purchase refused before cash moves | source-verified | `buyAutomationAsset` duplicate check; committed test `automation-fixes-rules.test.ts` F8 |
| 60-head minimum from persisted herd head | source-verified | `scaleFor`/`scaleForAsset`; `AUTOMATION_ASSET_PROFILES.auto_scraper.minScale` |
| 20-asset cap enforced | source-verified | `MAX_AUTOMATION_ASSETS`, `assertLeverageState` |
| Insufficient cash refused and does not mutate cash | source-verified | `buyAutomationAsset` cash gate before `postLedgerEntry` |
| Exactly one `equipment`/`cash` post on success | source-verified | `buyAutomationAsset` `postLedgerEntry` call |
| Id `AUTO-ASSET-<n>` allocated from persisted high-water | source-verified | `nextSequenceAfter('AUTO-ASSET', …)`; `automation_asset_seq` |
| Refusals are non-destructive | source-verified | every failure branch returns the original `state` |

## Failure and recovery paths

| Refusal | Code | Recovery surfaced by the handler |
|---|---|---|
| Herd below 60 head | `SCALE_NOT_MET` | `enablingTool: get_automation_status`; response includes `minScale`, `scaleBasis`, `currentScale` |
| 20 assets already installed | `RECORD_CAP_EXCEEDED` | `enablingTool: sell_automation` |
| Cash below 4,000,000¢ | `INSUFFICIENT_FUNDS` | `enablingTool: borrow_operating_line` |
| Second scraper on the same herd/unscoped farm | `PRECONDITION_FAILED` (`reason: ALREADY_INSTALLED`) | `enablingTool: get_automation_status` |
| Unknown `linkedId` | `UNKNOWN_ID` | generic status read |

## Judgement

**Pass.** The purchase gate, id minting, idempotent ledger posting and
non-destructive refusal paths all resolve to live source, and the 60-head
threshold is read from persisted head rather than a caller value. The refusal
for a missing/unknown link is generic but does not create state.

## Validation status

- Evidence class: `source-verified`
- Runtime probe: not performed
- Stage verdict: functional

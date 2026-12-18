# Stage 2 — Purchase and scale gate

**Verdict: Partially functional.** The engine gate is correct and non-destructive, but the provider schema does not admit the `linkedId` argument the handler reads, and the success payload does not return the minted asset id (RM-07).

## Public surface

`buy_automation` (`operations.ts#buy_automation`, phase `M/A/E`, domain `operations`, exactly one provider-visible entry). Handler keys read: `assetKind`/`kind` and `linkedId`. Exported provider schema keys (static evaluation of `exportToolSchemas()`): `action, assetClass, assetId, assetKind, daysLate, dry_run, monthsLate, offFarmHours, verb` — **no `linkedId`**.

## Trace of `automation-assets.ts#buyAutomationAsset`

| Check | Behaviour | Exact source |
|---|---|---|
| Unknown kind | `UNKNOWN_PRODUCT` before any state change | `buyAutomationAsset` |
| Feeder link required | `auto_feeder` without `linkedId` → `VALIDATION_ERROR` (not the milker) | same |
| Duplicate | Same kind with overlapping link → `ALREADY_INSTALLED`; the tool maps it to `PRECONDITION_FAILED` and adds `enablingTool: get_automation_status` | same; `operations.ts#buy_automation` |
| Scale | `scaleForAsset(state, kind, linkedId) < 40` → `SCALE_NOT_MET` | same |
| Cap | `assets.length >= 20` → `RECORD_CAP_EXCEEDED` | same |
| Cash | `state.finance.cashCents < 18,000,000` → `INSUFFICIENT_FUNDS` | same |
| Id | `AUTO-ASSET-<n>` from `core/ids.ts#nextSequenceAfter` over existing assets **and** the persisted `programsState.funds.automation_asset_seq` high-water mark, so a sold id is never recycled | same |
| Posting | One `postLedgerEntry`: debit `equipment` 18,000,000 / credit `cash` 18,000,000; `finance.cashCents` is re-derived from the ledger; the sequence is stored | same |
| Generator hook | `installGenerator` only for `generator_auto_transfer`; the milker path returns the purchased state unchanged | same |

A failed purchase returns the original `state` object for every rejection above, so nothing is posted, minted or stamped on failure.

## Reachability

The opening state has 10,000,000¢ cash and no dairy herd, so the first realistic calls are `SCALE_NOT_MET` and then `INSUFFICIENT_FUNDS`. Both are specific: the failure payload carries `kind`, `reason`, `capitalCents`, `annualMaintenanceCents`, `powerKw`, `minScale`, `scaleBasis` and `currentScale`. The agent needs to acquire 40 dairy head (200,000¢/head catalog price = 8,000,000¢) and raise cash to 18,000,000¢ (starting cash 10,000,000¢), for example through the operating line or a season of milk sales.

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| All gates run before any ledger posting | source-verified | `automation-assets.ts#buyAutomationAsset` |
| Id is monotonic across sales | source-verified | `core/ids.ts#nextSequenceAfter`; `automation_asset_seq` write in `buyAutomationAsset` |
| Capital posts once to `equipment`/`cash` | source-verified | `automation-assets.ts#buyAutomationAsset`; `ledger.ts#postLedgerEntry` |
| Scale is real dairy head, not a caller value | source-verified | `automation-assets.ts#scaleForAsset` |
| `linkedId` is read by the handler but absent from the exported schema | source-verified (static evaluation) | `operations.ts#buy_automation`; `tools/registry.ts#fallbackInputSchema`, `#mutationToolArgKeys`; `input-schema-fallbacks.json` entry `buy_automation` |
| Success payload omits the minted asset id | source-verified | `operations.ts#buy_automation` success branch |

## Findings

- **RM-07 (Medium)** — `buy_automation` does not advertise `linkedId` (or `linked_id`), and its result does not disclose the new asset id. See [findings-and-fixes.md](findings-and-fixes.md#rm-07).

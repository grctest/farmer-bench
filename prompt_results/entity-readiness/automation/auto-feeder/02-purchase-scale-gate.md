# Stage 2: Purchase and scale gate

**Stage verdict: Partially functional** — evidence class **source-verified** (no runtime probe was performed).

The engine gate is implemented and correct. The agent-facing contract is not: the provider-visible `buy_automation` schema omits `linkedId`, and `buyAutomationAsset` refuses every `auto_feeder` purchase without it. An agent that conforms to the advertised schema cannot buy the asset.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | FAIL | `providerVisibleTools()` publishes `buy_automation` with properties `action, assetClass, assetId, assetKind, daysLate, monthsLate, offFarmHours, verb, dry_run` — no `linkedId`. The handler reads only `linkedId` (`operations.ts` line 718) and the engine hard-requires it for `auto_feeder` (`automation-assets.ts` lines 155–157). |
| Reachable | FAIL | A correct agent following the schema has no legal argument that satisfies the feeder link requirement; `herdId`/`herd_id`/`assetId` are not read as a link. The dispatch validation schema would accept `linkedId` if a provider emitted it (it is in `ALL_TOOL_ARG_KEYS`), but the provider-facing contract never admits it. |
| Executed | PASS | When called with `linkedId`, `buyAutomationAsset` mints `AUTO-ASSET-<n>`, posts one `equipment`/`cash` ledger pair and returns the new asset (lines 179–227); the `buy_automation` handler routes to it (operations.ts lines 720–725). |
| Effective | PASS | The asset is appended to `extendedSystems.automationAssets.assets`, the sequence high-water mark is stored in `programsState.funds.automation_asset_seq`, and `get_automation_status` reads it back. |
| Observable and recoverable | PARTIAL | Refusals are specific: `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`, `ALREADY_INSTALLED` (mapped to `PRECONDITION_FAILED` with `enablingTool: get_automation_status`). But the blocked purchase has no recovery: the missing `linkedId` is not a recoverable agent error. |
| Settled and durable | PASS | A failed purchase returns before any ledger posting; a successful one posts exactly once and sets `finance.cashCents` from `accountBalanceCents(ledger, 'cash')`. |
| Repeatable and economical | NOT VERIFIED | No season run; a second unit of the same kind is allowed only for a different linked herd (duplicate check lines 162–169). |

## Trace

`src/farmbench/engine/automation-assets.ts#buyAutomationAsset` (lines 147–240):

1. `UNKNOWN_PRODUCT` if the profile is absent (type-impossible from the tool, which pre-validates).
2. **Hard link requirement** (155–157): `kind === 'auto_feeder' && linkedId` empty → `VALIDATION_ERROR`.
3. Duplicate guard (162–169): same kind and same (or absent) link → `ALREADY_INSTALLED`; for `auto_feeder` a second unit on a second herd is allowed.
4. Scale gate (170–172): `scaleForAsset(state, kind, linkedId) < profile.minScale` → `SCALE_NOT_MET`; the 40-head minimum is read from the linked herd only.
5. Cap (173–175): 20 installed → `RECORD_CAP_EXCEEDED`.
6. Cash (176–178): `finance.cashCents < capitalCents` → `INSUFFICIENT_FUNDS`.
7. Id and ledger (179–208): `nextSequenceAfter('AUTO-ASSET', assets, funds['automation_asset_seq'])`; debit `equipment`, credit `cash` for 2,500,000¢.
8. Persisted result (209–227): asset `{ id: AUTO-ASSET-<n>, kind, linkedId, installedYearIndex, installedDay, conditionPct: 100 }`, updated sequence, cash recomputed.
9. `installGenerator` is called only for `generator_auto_transfer` (231–239).

Tool boundary `src/farmbench/tools/registry/operations.ts#buy_automation` (order 76, phase M/A/E, lines 706–764): validates `isAutomationAssetKind`, reads `linkedId` only, maps `ALREADY_INSTALLED` → `PRECONDITION_FAILED`, and reports `minScale`, `scaleBasis` and `currentScale` on refusal.

Schema origin: the tool entry has no hand-written schema, so `TOOL_REGISTRY` builds one through `fallbackInputSchema` → `fallbackArgKeysFor('buy_automation')` (per-tool JSON list includes `linkedId`, plus `COMMON_TOOL_ARG_KEYS`) → `mutationToolArgKeys` (`src/farmbench/tools/registry.ts`, lines 392–413), which keeps a key only when its words appear in the tool name/action/description. The description never says "linked", so `linkedId` is dropped. This is a pure schema-projection defect, not an engine gap.

## Entity-specific checks from the prompt

- Rejects `SCALE_NOT_MET`, `RECORD_CAP_EXCEEDED`, `INSUFFICIENT_FUNDS`: all present and ordered before any posting.
- Mints `AUTO-ASSET-<n>`: yes, from the persisted high-water mark so a sold asset's id is not reused.
- Posts `equipment`/`cash` once: yes, one `postLedgerEntry` with two entries.
- Minimum 40 head from real herd state: yes through `scaleForAsset`; an unknown herd id yields scale 0 and therefore `SCALE_NOT_MET` (AF-L4).
- Failed purchase posts nothing: yes, every refusal returns before the ledger block.

## Findings

- **AF-C1 (Critical)** — `buy_automation` provider schema omits `linkedId`, blocking every `auto_feeder` purchase. See [findings-and-fixes.md](findings-and-fixes.md).
- **AF-L4 (Low)** — an unknown herd id is reported as `SCALE_NOT_MET` rather than `UNKNOWN_ID`.
- **AF-L5 (Low)** — `assetId` is declared on `buy_automation` but silently ignored by the handler.

Back to the [pack index](README.md).

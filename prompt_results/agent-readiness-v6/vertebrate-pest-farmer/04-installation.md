# Stage 4 — Installation

**Question:** `install_wildlife_control` — control aliases, cash posting, active-control pruning, record caps, unique IDs and dated expiry.

**Stage verdict:** **Partially functional.** The purchase is real, balanced, capped, idempotently keyed and dated, with decaying efficacy. Two gaps: the default payback gate consults hidden pressure when no fresh sighting exists (W-62-2), and declared payback aliases are accepted by validation but silently ignored by the handler (W-62-4). No runtime probe was run.

## Evidence matrix

| Claim | Evidence class | Source symbol |
|---|---|---|
| Tool registered once, `field_work`, `M/A/E`, order 91.2, hand-written schema via `schemaWithExtraArgs` | source-verified | `src/farmbench/tools/registry/wildlife.ts:131–147`; `src/farmbench/tools/registry/schema-extras.ts#schemaWithExtraArgs` (17) |
| `controlId`/`control_id` and `fieldId`/`field_id` accepted; aliases normalized at the boundary | source-verified | `src/farmbench/tools/registry/wildlife.ts:149–151`; `src/farmbench/tools/registry-types.ts#TOOL_ARG_ALIASES` (270), `#normalizeToolArgKeys` (354) |
| Default enforcement (`requireEconomicPayback = advisoryOnly !== true`); below-threshold refused before cash moves | source-verified | `src/farmbench/tools/registry/wildlife.ts:154–163`; `src/farmbench/engine/wildlife.ts:703–705` |
| Duplicate active control refused; cap 4 active controls per field; cash checked before posting | source-verified | `src/farmbench/engine/wildlife.ts#installWildlifeControl` (675–690), `#MAX_WILDLIFE_CONTROLS_PER_FIELD` (137) |
| Expired controls pruned before cap/count; unique `WC-*` id | source-verified | `src/farmbench/engine/wildlife.ts:675–677, 706–714`; `src/farmbench/core/ids.ts#uniquePrefixedId` |
| Cost from `acres × costCentsPerAcre`, balanced `crop_protection`/`cash` post, cash mirrored from ledger | source-verified | `src/farmbench/engine/wildlife.ts:684–687, 715–747`; `src/farmbench/engine/ledger.ts#postLedgerEntry` (150) |
| Dated expiry via `installedYearIndex`/`installedDay` and `persistenceDays`/`habituationPerDay` | source-verified | `src/farmbench/engine/wildlife.ts#controlEfficacy` (272–291) |
| Payback decision uses hidden `wildlifePressure` when no fresh observation exists | source-verified | `src/farmbench/engine/wildlife.ts:691–704` |
| `enforcePayback`/`enforce_payback`/`advisory_only` declared but not read or echoed by handler | source-verified | `src/farmbench/tools/input-schema-fallbacks.ts:112–117`; `src/farmbench/tools/registry/wildlife.ts:147–176` |
| Result codes registered | source-verified | `src/farmbench/tools/tool-codes.ts#TOOL_RESULT_CODES` (states `BELOW_ECONOMIC_THRESHOLD`, `DUPLICATE_CONTROL`, `RECORD_CAP_EXCEEDED`) |

## Complete trace

**Public tool / action and exact schema.** `install_wildlife_control`, `field_work`, `M/A/E`, order 91.2. Provider schema is hand-written with `schemaWithExtraArgs('install_wildlife_control', 'field_work', { advisoryOnly: { type: 'boolean' } })`: all generated fallback keys plus `advisoryOnly`, plus `dry_run` because `field_work` is a dry-run domain. Fallback keys include `controlId`/`control_id`, `fieldId`/`field_id`, and the payback aliases `enforcePayback`/`enforce_payback`/`advisory_only` (`input-schema-fallbacks.ts:112–117`). `field_work` is a dry-run domain, so the dispatcher wraps the handler via `withDryRun`.

**Registration and availability predicate.** One entry, no `available`/`prerequisite`; admitted in `M/A/E`. No inventory/certification/capacity gate — it is a direct cash purchase. Insufficient cash returns the engine code `INSUFFICIENT_FUNDS` with no ledger posting (the sibling `scout_wildlife` adds `enablingTool: borrow_operating_line` on that same condition).

**Handler.** `invoke` (147–177): validate `controlId` with `isWildlifeControlId`, resolve `fieldId`, then call `installWildlifeControl(state, fieldId, controlId, clock, { requireEconomicPayback: input['advisoryOnly'] !== true, seed: context.seed })`. On success it returns `OK` with `fieldId`, `controlId`, `costCents`, `targets` and the engine `data` block; on failure it returns the engine code with `fieldId`/`controlId`.

**Engine mutation.** `installWildlifeControl` (661–765): resolve field/profile → prune active controls (675–677) → duplicate check (678–680) → cap check (681–683) → cost and cash check (684–690) → choose observations (`freshWildlifeObservation(field)?.values`, else hidden `wildlifePressure` when the seam exists, else `undefined`) (691–695) → `wildlifeTreatmentDecision` (696–702) → default payback refusal (703–705) → allocate `WC-*` id against all persisted controls (706–714) → post balanced ledger (715–727) → write field with `controls: [...active, control]`, `observations: existing` (728–735) → return new state with recomputed `finance.cashCents` (736–764).

**Scheduler / Night caller.** None at install time; the dated expiry is consumed later by `controlEfficacy` on every agronomy tick (stage 5) and by harvest bird-damage settlement (`crop-completion-harvest.ts:1239–1251`).

**Persisted state and invariants.** `WildlifeControlRecord` on `field.wildlife.controls`; invariants at `invariants-extra.ts:566–583` cap controls at 4 and require a published control id and day 1..365. The dispatcher's `assertStateInvariants`/`assertNoCatalogReferences` guard runs on commit (`dispatcher.ts:1618–1625`).

**Observation / alert.** The install result returns `economicThreshold`, `preventableLossCentsPerAcre`, `netBenefitCentsPerAcre`, `economicPayback`, `economicPaybackAdvisoryOnly` and the catalogue (748–763). `get_wildlife_status` then reports each installed control's remaining efficacy and decision fields (stage 1).

**Ledger / NAV settlement.** One balanced posting per install; `crop_protection` is an expense and `cash` is credited, so NAV falls by the installed cost. No receivable or capital asset is created for the physical control.

**Exact source symbol summary.** `src/farmbench/tools/registry/wildlife.ts#wildlifeToolEntries` (install invoke); `src/farmbench/engine/wildlife.ts#installWildlifeControl`, `#controlEfficacy`, `#wildlifeTreatmentDecision`, `#wildlifeControlCatalogue`; `src/farmbench/tools/registry-types.ts#normalizeToolArgKeys`.

## Gate assessment

- **Exposed:** pass — one entry, aliases admitted, closed schema. (Alias *honoring* is partial — W-62-4.)
- **Reachable:** partial — a never-scouted field cannot pass the default payback gate, so the agent must scout first (which activates damage, M-62-1); with a stale sighting, the gate uses hidden pressure (W-62-2).
- **Executed:** pass — dispatcher normalization/validation → handler → balanced ledger and field mutation.
- **Effective:** pass — installs a real decaying control that reduces the damage factor (stage 5).
- **Observable and recoverable:** partial — codes are specific and registered, but `BELOW_ECONOMIC_THRESHOLD` can be produced by pressure the agent was never shown.
- **Settled and durable:** pass — cash/ledger agree; id uniqueness, cap and dated expiry survive invariant checks and year boundaries.
- **Repeatable and economical:** mechanically repeatable after expiry; profitability not established (stage 7).

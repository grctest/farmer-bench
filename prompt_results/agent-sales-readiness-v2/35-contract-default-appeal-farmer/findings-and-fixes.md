# Findings and fixes — contract default and appeal

All findings are source-verified; no runtime probe was run.

## F35-1 (Critical) — The buyer-default marker is never written, so the haircut/blacklist/appeal loop is unreachable

- **Evidence class:** source-verified.
- **Location:** `engine/marketing-contracts.ts:151-153` (definition), `183`/`837` (readers), `301-313` (clearer), `941-945` (blacklist writer inside the gated branch).
- **Detail:** `rg "buyer_default:"` finds only the definition and the readers. No code appends `buyerDefaultKey(id)` to `programsState.applications`. The buyer-default branch therefore never runs; it is the only writer of `blacklistedBuyers`.
- **Why it matters:** the lens's core loop (default -> 50% haircut -> blacklist -> appeal) is dead. It is a core-loop blocker.
- **Exact fix:** when a deferred-pay buyer fails to pay by the payment day (or a seeded default event fires), append `buyerDefaultKey(contract.id)` to `programsState.applications` before the haircut branch, and ensure the marker is persisted through the invariant hub.
- **Positive regression:** seed 42, deferred-pay contract whose buyer misses payment -> marker present, receivable paid at 50%, buyer blacklisted, `BUYER_DEFAULT` notice, standing -25.
- **Negative regression:** a paid deferred-pay contract -> no marker, full receivable paid, buyer not blacklisted.

## F35-2 (High) — Appeal evidence tools do not exist / have no writers

- **Evidence class:** source-verified.
- **Location:** `tools/registry/market-channels.ts:253`; `engine/marketing-contracts.ts:174-189`, `232-294`.
- **Detail:** the denial points to `file_force_majeure`, which is not a registered tool. `fileForceMajeureRecord` has no caller. `SAFETY_INSPECTION_DONE` / `safety_inspection_done:` are only read, never written.
- **Why it matters:** even a blacklisted buyer could never satisfy the appeal gate; the appeal is advertised but unwinnable.
- **Exact fix:** register `file_force_majeure` (or point to the real tool), and add a safety-inspection tool that records `safety_inspection_done:<year>`. Or accept the buyer-default marker alone once F35-1 is fixed.
- **Positive regression:** with a filed force-majeure record, appeal passes the gate and restores standing.
- **Negative regression:** evidence argument without corroborating state -> `APPEAL_DENIED`.

## F35-3 (Medium) — Collection delay is inert because recovery is zero

- **Evidence class:** source-verified.
- **Location:** `marketing-contracts.ts:156`, `163`, `909-929`.
- **Detail:** a collection is scheduled only when `haircut * RECOVERY_PCT > 0`; recovery is 0.
- **Why it matters:** `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` never changes when cash lands, and `settleDueCollections` never receives an item from a default.
- **Exact fix:** set a calibrated positive recovery, or delete the delay constant and the collection branch to avoid advertising a dead path.
- **Positive regression:** recovery 20% -> a collection item for 20% of the haircut is scheduled 30 days later and paid by `settleDueCollections`.
- **Negative regression:** recovery 0 -> no collection item, permanent write-off notice.

## F35-4 (Medium) — Default markers and due collections are not observable

- **Evidence class:** source-verified.
- **Location:** `market-channels.ts:394-405`; no scheduled-collection slice in `observe*.ts` (`rg "kind === 'collection'|COLLECTION_PENDING"` -> none).
- **Detail:** `get_market_standing` exposes only counters/lists; the per-contract marker and scheduled collections are hidden.
- **Exact fix:** add `buyerDefaultMarkers` and `scheduledCollections` to `get_market_standing` and to the observation deadlines.
- **Positive regression:** a defaulted contract shows its marker and collection due day.
- **Negative regression:** clean contracts show empty lists.

## F35-5 (Low) — Seeded appeal draw is computed but unused

- **Evidence class:** source-verified.
- **Location:** `market-channels.ts:265-279`.
- **Detail:** `draw` is reported as `reviewDraw` but `granted` is hardcoded `true`.
- **Exact fix:** either remove the draw or document it as a replay fingerprint only.
- **Positive regression:** n/a.
- **Negative regression:** n/a.

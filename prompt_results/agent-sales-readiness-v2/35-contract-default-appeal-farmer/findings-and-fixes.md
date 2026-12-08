# Findings and fixes — contract default and appeal

All findings are source-verified; no runtime probe was run.

## F35-1 (Critical) — The buyer-default marker is never written, so the haircut/blacklist/appeal loop is unreachable

- **Evidence class:** source-verified.
- **Location:** `engine/marketing-contracts.ts:151-153` (definition), `183`/`837` (readers), `301-313` (clearer), `941-945` (blacklist writer inside the gated branch).
- **Detail:** `rg "buyer_default:"` finds only the definition and the readers. No code appends `buyerDefaultKey(id)` to `programsState.applications`. The buyer-default branch therefore never runs; it is the only writer of `blacklistedBuyers`.
- **Why it matters:** the lens's core loop (default -> 50% haircut -> blacklist -> appeal) is dead. It is a core-loop blocker.
- **Re-verified:** writers of `buyerDefaultKey` are absent: the only `buyer_default:` hits are the definition (`marketing-contracts.ts:151-152`), `appealEvidenceSatisfied` (`183`), the deferred-pay reader (`837`), the appeal clearer (`301-313`) and the observation slice (`observe-views.ts:1382-1391`). The blacklist append is inside the `buyerDefaults` branch (`marketing-contracts.ts:941-945`) (source-verified). `lat.md/marketing-channels.md` itself states no current public workflow writes the marker.
- **Exact fix:** when a deferred-pay buyer fails to pay by the payment day (or a seeded default event fires), append `buyerDefaultKey(contract.id)` to `programsState.applications` before the haircut branch, and ensure the marker is persisted through the invariant hub.
- **Improved fix:** "fails to pay" cannot be observed before the payment attempt, so decide the default deterministically before paying: e.g. roll a seeded buyer-default draw keyed on `(seed, contract.id, paymentYearIndex, paymentDay)` (or derive it from persisted buyer standing below a published threshold), append the marker for due deferred-pay contracts, then let the existing `buyerDefaults` branch at `marketing-contracts.ts:834-1000` apply the haircut, blacklist and notice. Also expose the marker through `get_market_standing` (see F35-4). Regression: a deferred-pay contract whose seeded draw defaults -> marker written, 50% haircut posted, buyer blacklisted, appeal evidence-ready; a paid contract -> no marker and full receivable.
- **Positive regression:** seed 42, deferred-pay contract whose buyer misses payment -> marker present, receivable paid at 50%, buyer blacklisted, `BUYER_DEFAULT` notice, standing -25.
- **Negative regression:** a paid deferred-pay contract -> no marker, full receivable paid, buyer not blacklisted.

## [INVALIDATED] F35-2 (High) — Appeal evidence tools do not exist / have no writers

- **Evidence class:** source-verified.
- **Location:** `tools/registry/market-channels.ts:253`; `engine/marketing-contracts.ts:174-189`, `232-294`.
- **Detail:** the denial points to `file_force_majeure`, which is not a registered tool. `fileForceMajeureRecord` has no caller. `SAFETY_INSPECTION_DONE` / `safety_inspection_done:` are only read, never written.
- **Why it matters:** even a blacklisted buyer could never satisfy the appeal gate; the appeal is advertised but unwinnable.
- **Exact fix:** register `file_force_majeure` (or point to the real tool), and add a safety-inspection tool that records `safety_inspection_done:<year>`. Or accept the buyer-default marker alone once F35-1 is fixed.
- **Positive regression:** with a filed force-majeure record, appeal passes the gate and restores standing.
- **Negative regression:** evidence argument without corroborating state -> `APPEAL_DENIED`.
- **Invalidation (enhancement pass):** the evidence tools now exist. `file_force_majeure` is registered at `tools/registry/compliance.ts:805-861` and calls `fileForceMajeureRecord` at `compliance.ts:842`. `schedule_safety_inspection` and `complete_safety_inspection` are registered at `tools/registry/labor.ts:2099-2214`, and completion writes `safety_inspection_done:<year>` plus a `SAFETY_INSPECTION_DONE` notice (`engine/safety.ts:313-360`). The appeal's evidence gate is therefore satisfiable; its remaining unreachability is only the missing blacklist writer (F35-1), not missing evidence tools.

## F35-3 (Medium) — Collection delay is inert because recovery is zero

- **Evidence class:** source-verified.
- **Location:** `marketing-contracts.ts:156`, `163`, `909-929`.
- **Detail:** a collection is scheduled only when `haircut * RECOVERY_PCT > 0`; recovery is 0.
- **Why it matters:** `BUYER_DEFAULT_COLLECTION_DELAY_DAYS` never changes when cash lands, and `settleDueCollections` never receives an item from a default.
- **Re-verified:** `recoverableCents = round(haircutCents * BUYER_DEFAULT_COLLECTION_RECOVERY_PCT)` with the constant 0 (`marketing-contracts.ts:163`, `909-913`); the collection item is booked only when `recoverableCents > 0` (`912-929`), and `settleDueCollections` pays only existing `kind === 'collection'` items (`316-364`) (source-verified).
- **Exact fix:** set a calibrated positive recovery, or delete the delay constant and the collection branch to avoid advertising a dead path.
- **Improved fix:** if a positive recovery is adopted, keep it inside the same 50% haircut accounting: the collection must credit `marketing` for the recovered part so the earlier haircut debit is not left overstated, and it must be keyed by `COLLECT-<contractId>` so a replay cannot pay twice. If the branch is deleted, keep the `BUYER_DEFAULT_WRITE_OFF` notice so the permanent loss stays visible. Regression: recovery 20% -> one collection item for 20% of the haircut, paid 30 days later, marketing net of the two entries equals the permanent loss; recovery 0 -> no item and the write-off notice remains.
- **Positive regression:** recovery 20% -> a collection item for 20% of the haircut is scheduled 30 days later and paid by `settleDueCollections`.
- **Negative regression:** recovery 0 -> no collection item, permanent write-off notice.

## F35-4 (Medium -> Low, scope corrected) — Default markers and due collections are not observable

- **Evidence class:** source-verified.
- **Location:** `market-channels.ts:394-405`; no scheduled-collection slice in `observe*.ts` (`rg "kind === 'collection'|COLLECTION_PENDING"` -> none).
- **Detail:** `get_market_standing` exposes only counters/lists; the per-contract marker and scheduled collections are hidden.
- **Re-verified (corrected):** the per-contract marker IS observable in the observation contracts slice: `defaultMarkers`, `blacklistedBuyers` and `appealEvidenceReady` are built at `observe-views.ts:1379-1415` (from `buyer_default:` application entries at `1381-1384`). What remains hidden is scheduled/due collections: there is no `collection` slice in observation, and the `COLLECTION_PENDING` notice only exists inside the buyer-default branch (`marketing-contracts.ts:962-973`). Since that branch is unreachable (F35-1) and recovery is zero (F35-3), a collection item cannot currently exist at all, so the practical gap is Low.
- **Exact fix:** add `buyerDefaultMarkers` and `scheduledCollections` to `get_market_standing` and to the observation deadlines.
- **Improved fix:** add the markers list to `get_market_standing` for symmetry with observation, and surface `state.scheduled.filter(item => item.kind === 'collection')` in the obligations/deadlines view if the collection path is kept; otherwise close this as documentation once F35-1/F35-3 are resolved.
- **Positive regression:** a defaulted contract shows its marker and collection due day.
- **Negative regression:** clean contracts show empty lists.

## F35-5 (Low) — Seeded appeal draw is computed but unused

- **Evidence class:** source-verified.
- **Location:** `market-channels.ts:265-279`.
- **Detail:** `draw` is reported as `reviewDraw` but `granted` is hardcoded `true`.
- **Re-verified:** `draw = uniform(seed, 'events', day, ..., buyer)` at `market-channels.ts:265-278`; `granted = true` at `279`; `reviewDraw: draw` is echoed at `378` (source-verified).
- **Exact fix:** either remove the draw or document it as a replay fingerprint only.
- **Positive regression:** n/a.
- **Negative regression:** n/a.

## New findings (enhancement pass)

## NEW-01 (Low) — Appeal evidence is not scoped to the appealed buyer

- **Evidence class:** source-verified.
- **Location:** `marketing-contracts.ts:174-189` (`appealEvidenceSatisfied`), `market-channels.ts:245` (call), `marketing-contracts.ts:301-313` (`clearBuyerDefaultMarkers`).
- **Detail:** `appealEvidenceSatisfied` accepts any `buyer_default:` entry in `programsState.applications`, without checking that the marker belongs to a contract with the appealed buyer. A blacklisted buyer A can therefore satisfy the evidence gate with buyer B's default marker (or with an unrelated safety-inspection notice), pay the 25,000c fee and be granted the appeal. `clearBuyerDefaultMarkers` then clears only A's markers, leaving B's in place.
- **Why it matters:** the appeal is advertised as evidence-backed per counterparty, but the corroboration is cross-buyer, so the gate can be cleared with someone else's evidence.
- **Exact fix:** pass the appealed buyer into `appealEvidenceSatisfied` and require a `buyer_default:` marker for one of that buyer's contracts (`clearBuyerDefaultMarkers` already computes exactly that set at `301-313`); keep safety-inspection and force-majeure evidence as documented farm-level alternatives only if intended.
- **Positive regression:** buyer A blacklisted, only buyer B has a default marker -> A's appeal is `APPEAL_DENIED` with no fee.
- **Negative regression:** buyer A's own marker still satisfies the gate and the granted path is unchanged.

## Enhancement pass summary

| ID | Disposition | Severity | Evidence |
|---|---|---|---|
| F35-1 | Confirmed; fix improved (deterministic default decision, observation) | Critical | `marketing-contracts.ts:151-152`, `834-1000` |
| F35-2 | Invalidated: evidence tools exist | High (void) | `compliance.ts:805-861`; `labor.ts:2099-2214`; `safety.ts:313-360` |
| F35-3 | Confirmed; fix improved (marketing accounting, once-key) | Medium | `marketing-contracts.ts:163`, `909-929` |
| F35-4 | Corrected (markers are observable; collections are not) | Medium -> Low | `observe-views.ts:1379-1415`; `market-channels.ts:394-405` |
| F35-5 | Confirmed | Low | `market-channels.ts:265-279`, `378` |
| NEW-01 | New | Low | `marketing-contracts.ts:174-189`, `301-313`; `market-channels.ts:245` |

Counts: 3 confirmed, 1 corrected, 1 invalidated, 1 new. All claims source-verified; runtime not re-probed.

# Findings and fixes — welfare-premium farmer (v6 re-run)

All findings below were derived **source-first** from the current tree; no tests, dispatcher probes or model providers were run. Finding IDs are preserved from the prior audit where the prompt supplies them (WP-01, WP-03, WP-08); new current findings are WP-09–WP-11. Counts: **0 Critical, 1 High, 2 Medium, 1 Low**.

## Severity ranking

| ID | Severity | One-line finding | Stage |
|---|---|---|---|
| WP-09 | **High** | Standing-care duties stamp the care ledger without the inventory/water guards used by `husbandry_task`, so a "fed" welfare signal can be maintained with zero feed consumed | 2 |
| WP-11 | Medium | `sellLivestockProduct` discards the standstill-evasion fine posted inside the shared sale gate when the gate allows the sale | 6 |
| WP-10 | Medium | `manage_livestock` handles live `auction` and `processor_delivery` but omits them from the advertised action list; the exported action-enum constant has no caller | 5, 6 |
| WP-08 | Low | Stale-bedding downgrade applies only to poultry litter; every mammal keeps the full 10-point bedding component | 1, 2 |

---

## WP-09 — High — standing-care duty bypasses inventory/water guards

**Source-verified evidence.**

- `src/farmbench/engine/workforce.ts#runDutyRound` (line 527): `pay(...)` at 552 then `recordCareTask(next, duty.herdId, duty.task, clock)` at 560.
- `src/farmbench/engine/workforce.ts#advanceStandingDuties` (line 693): the Night pass calls `recordCareTask(next, duty.herdId, duty.task, state.clock)` at 761; it is reached via `src/farmbench/engine/delegation.ts#advanceDelegationNight` (line 580) from `src/farmbench/engine/labor-system.ts` lines 528/636/649 — a live Night caller.
- `src/farmbench/engine/workforce.ts#careTaskBlocker` (line 277) checks only worker skill, specialty and availability; `pay` (line 320) posts nothing for 0-cost tasks (feed/water/bedding).
- Neither path calls `src/farmbench/engine/care.ts#creditCareReserves` (line 615), the inventory-backed feed credit and balanced `feed`/`inventory` ledger posting (lines 653–702).
- A third writer has the same shape: `src/farmbench/tools/registry/labor.ts#feeding_assist` (lines 173–185) stamps `recordCareTask(state, targetId, 'feed', clock)` **before** looking for a kg feed lot, and calls `creditCareReserves` with no `inventoryLotId` when none exists — which returns state unchanged (care.ts line 664) — so the fed stamp survives with no inventory drawn.
- By contrast `src/farmbench/tools/registry/animal-care.ts#husbandry_task.invoke` requires a kg ration lot for `feed` (lines 563–585) and a working `water_system` for `water` (lines 404–442).
- Effect: `recordCareTask` stamps `lastFedDay`/`lastWaterCheckDay`, which `src/farmbench/engine/care.ts#careStatus` (line 399) reads; `src/farmbench/engine/livestock-welfare.ts#herdWelfare` (lines 166–173) folds that into `careScore` and therefore `premiumMultiplier`. The premium's care input can be held current with no feed inventory drawn and no water source.

**Impact.** Advertised capability is live but materially misleading (the care ledger says "fed" while reserves are empty), and it is economically exploitable: it avoids the ration cost that WP-01 deliberately made authoritative. Not a direct cash mint (the +8% ceiling still holds). **High.**

**Exact fix.**
1. In `src/farmbench/engine/workforce.ts`, add a shared helper `applyDutyCareEffects(state, herd, task, clock, catalog, seed)` that mirrors `animal-care.ts#husbandry_task.invoke`: resolve a kg ration lot through `livestock-ration.ts#isRationProduct` (line 168) when `task === 'feed'`, reject with `PREREQUISITE`/`order_input` when absent, call `care.ts#creditCareReserves` with catalog `daily_feed_kg_per_head` / `daily_water_l_per_head` and the resolved `inventoryLotId`, and check `livestock-husbandry.ts#stockWaterOutage` (line 1866) + a non-failed `water_system` before a `water` duty — the same imports `animal-care.ts` already uses.
2. Call that helper from both `runDutyRound` (replace the bare `recordCareTask` at line 560), `advanceStandingDuties` (replace line 761), and `tools/registry/labor.ts#feeding_assist` (replace the record-then-credit sequence at lines 175–184 with a single guarded call; refuse with `PREREQUISITE`/`order_input` before stamping when no lot exists). On a Night skip, emit the existing `DUTY_UNAVAILABLE` notice with `enablingTool: 'order_input'` / `repair_infrastructure_asset` instead of stamping care.
3. Keep `careTaskClaimedThisTick`/`careTaskClaimedThisDay` semantics: a standing round and a manual `husbandry_task` in the same tick must not both pay or both credit reserves.
4. Update `lat.md/tool-plumbing.md` and `lat.md/community-welfare.md#Animal care` (documentation only, outside this audit's write scope) to state that standing duties share the feed/water guard.

**Regression scenarios.**
- **Positive:** `manage_workforce action=roster` with `task:'feed'`, `assignees:[qualified hand]` on a herd with a 2,000 kg `layer-ration` lot → `run_round` reduces lot quantity/value, raises `feedReserveKg`, posts a balanced `feed`/`inventory` ledger pair, `careStatus.lastFedDays === 0`, `neglected === false`, and `welfarePremiumMultiplier` reflects the current care score. Night `advanceStandingDuties` does the same once per interval.
- **Negative:** same roster with no kg ration lot → `PREREQUISITE` with `enablingTool:'order_input'`, no care stamp, no reserve credit, no ledger entry; a standing `water` duty with `stockWaterOutage` true → `WATER_EMPTY` with `enablingTool:'manage_water_ops'` and no `lastWaterCheckDay` update.

---

## WP-11 — Medium — product-sale outlet drops the gate-posted evasion fine

**Source-verified evidence.**

- `src/farmbench/tools/livestock/registry-livestock-sales.ts#livestockProductGateBlock` (line 394): for each herd, `const gate = livestockSaleGate(state, {...})`; when `gate.allowed` it executes `continue` (line 424) and the function returns `null` **without returning `gate.state`**.
- `src/farmbench/engine/livestock-sale-gate.ts#livestockSaleGate` posts the deterministic 25,000c fine via `postEvasionFine` even on the `OK` path (lines 740–746, `#postEvasionFine` 339). The once-key `livestockEvasionFineOnceKey` (327) and persisted `livestockEvasionFines` marker make it single-shot.
- `sellLivestockProduct` calls the block at line 750 but does not assign `state = gate.state` on the allow path. The only reassignment is at line 1433 in the `schedulePickup && headRemoved > 0` branch. Live sale (`liveHeadSaleGateBlock` → `sellLivestock`), auction, cull and `send_to_processing` all return `state: gate.state`, so only this outlet drops it.

**Impact.** A seller with an unreported-movement marker can settle a product sale without the evasion consequence that every other outlet charges. Medium: a partial mechanic/compliance gap; becomes High if the persona deliberately probes the T7 unreported-move path, which is outside its scope.

**Exact fix.**
1. Change `livestockProductGateBlock` to accumulate the gate state: keep `let settled = state;` and on `gate.allowed` set `settled = gate.state; continue;`; return `null` only with a companion `state` (e.g. make the helper return `{ block: ToolInvocationResult | null; state: FarmState }`).
2. In `sellLivestockProduct` at line 750, assign `state = gateResult.state` (and use it for `preAuditState` at line 914 so a later rejection cannot erase the fine), mirroring the pattern already used at line 1433.
3. Preserve the once-key so a replay after the fix cannot double-post.

**Regression scenarios.**
- **Positive:** a layer herd carrying an unreported-movement evasion marker, selling `eggs` → the product sale posts exactly one `UNREPORTED_MOVEMENT_EVASION_FINE_CENTS` (25,000c) once-keyed ledger pair, `finance.cashCents` drops accordingly, `evasionFineCents` is reported, and a retry posts nothing more.
- **Negative:** a clean herd with no marker (or a second sale after the fine was marked) → no fine, `evasionFineCents` absent, ordinary product revenue settles unchanged.

---

## WP-10 — Medium — live sale verbs hidden from the advertised action list

**Source-verified evidence.**

- `src/farmbench/tools/livestock/registry-livestock-depth.ts#manageLivestockDepth` (line 189) handles `action === 'auction'` (pricing at 342–432) and `action === 'processor_delivery'` (line 512), both with real gate/grade/settlement paths.
- `src/farmbench/tools/livestock/registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` (line 3597) lists 31 verbs but **omits `auction` and `processor_delivery`**; the constant has **no live caller** (`grep` across `src/` shows only its declaration).
- The `manage_livestock` description in `src/farmbench/tools/livestock/livestock.ts` lines 96–97 also omits both verbs, while generated schemas type `action` as a plain string (`input-schema-fallbacks.ts#toolArgSchema` line 1846), so dispatch does admit them — but a description-driven agent cannot discover them.
- `get_livestock_guide#lifecycleVerbs` (`lifecycle-verbs.ts#LIFECYCLE_VERB_GUIDE`) maps cull/pickup/dump but not auction, so there is no second discovery surface.

**Impact.** A premium seller that wants the live ring cannot find the in-tool auction route from any advertised surface; `send_to_processing` and `sell` remain discoverable, so the capability is not fully dead. Medium (hidden state / material agent friction).

**Exact fix.**
1. Add `'auction'` and `'processor_delivery'` to `MANAGE_LIVESTOCK_ACTIONS` in `registry-livestock.ts`.
2. Add both verbs (with their accepted arguments: `head`/`headCount`, `transport`/`transportCondition`, `transportHours`/`hours`, and the ignored price keys) to the `manage_livestock` description in `livestock.ts#livestockToolEntries`, so generated provider schemas and prompts derive the enum from a single advertised list.
3. Make the constant live: have `fallbackInputSchema`/`toolArgSchema` derive the `action` enum from `MANAGE_LIVESTOCK_ACTIONS` for `manage_livestock` (or delete the dead constant and add the verbs only to the description — but do not leave both divergent). Keep `auction`'s caller bid/reserve/commission/shrink keys on the ignored-argument list (depth.ts lines 396–402).

**Regression scenarios.**
- **Positive:** the provider-facing `manage_livestock` schema's `action` includes `auction` and `processor_delivery`; a dispatch with a mature herd and `transportCondition:'careful'` settles through `auctionSale`/`processorDeliveryAcceptance` with the welfare multiplier applied once.
- **Negative:** an unknown verb (e.g. `action:'auction_fake'`) is still refused with `VALIDATION_ERROR` and no state change; caller-supplied `bidSpreadFraction`/`commissionBps` remain echoed as ignored.

---

## WP-08 — Low — mammal bedding staleness not scored in the dedicated component (still open)

**Source-verified evidence.**

- `src/farmbench/engine/livestock-welfare.ts#herdWelfare` lines 146–154: `const isLitter = herd.speciesId === 'layer' || herd.speciesId === 'broiler';` only when `isLitter` and `lastBeddingDays > 7` does `beddingScore` drop from 10 to 3 (6 when never recorded). Every mammal keeps the full 10 regardless of how stale `care.lastBeddingDay` is.
- `src/farmbench/engine/care.ts#careStatus` line 415–417 does add 0.25/day to `healthPenaltyPerDay` for all species, so the *care* component loses at most 1 point (`Math.round(0.25*4)`) — the 10-point dedicated bedding component does not move. The prompt's "still open (Low)" note is therefore accurate against current source.

**Impact.** Localized scoring drift: for sheep, swine and dairy herds, stale bedding is under-weighted relative to the published 7-day dry-bedding rule (`livestock-systems.md#Welfare and husbandry`) while the same herd's mastitis/bedding health pressure is real (`dairy-operations.ts#mastitisRiskFromBedding`). Low.

**Exact fix.**
1. In `herdWelfare`, replace the `isLitter`-only bedding branch with a species-aware staleness rule: keep 3 for litter (which also has `beddingStalenessPenaltyPerDay`), and for ruminants/swine with a persisted bedding seam (`care.lastBeddingDay` present) and `beddingDays > BEDDING_DRY_DAYS`, set `beddingScore = 6` and push `'stale bedding'`. Leave `beddingScore = 10` when there is no bedding ledger (no retroactive punishment), matching `careStatus` semantics.
2. Keep the published `BEDDING_DRY_DAYS = 7` authority in `livestock-husbandry.ts` and import it rather than hard-coding 7 in both `care.ts` and `livestock-welfare.ts`.
3. Update the `get_welfare_report` description to say bedding staleness is scored for bedded mammals as well as poultry litter (documentation; outside this audit's write scope).

**Regression scenarios.**
- **Positive:** a sheep herd with `care.lastBeddingDay` 12 days old scores 6 on `beddingScore` and publishes `issues` containing `stale bedding`; its `welfarePremiumMultiplier` is correspondingly lower than a freshly bedded identical herd.
- **Negative:** the same sheep herd with fresh bedding keeps 10; a mammal with no bedding ledger keeps 10 (not retroactively punished); layer/broiler behavior is unchanged.

---

## Resolved since prior audit

These are recorded as **historical** prompts from the audit specification and re-derived against current source; they are not re-probed at runtime.

### WP-01 (Critical) — resolved on the `husbandry_task`/sale path; partially regressed via standing duties (WP-09)

- **Care feed is inventory-backed and balanced.** `src/farmbench/engine/care.ts#creditCareReserves` (line 615) draws a day of feed from a kg inventory lot, reduces `lot.quantity`/`lot.valueCents`, credits `herd.feedReserveKg`/`feedReserveValueCents`, and posts a balanced `feed` debit / `inventory` credit (`postLedgerEntry`, lines 684–702) with `finance.cashCents` re-derived from the journal. `animal-care.ts#husbandry_task.invoke` refuses a `feed` task with no ration lot (`PREREQUISITE` + `order_input`, lines 563–585). **source-verified.**
- **All-outlet `livestockSaleGate` is live.** Confirmed callers: `liveHeadSaleGateBlock` (registry-livestock.ts line 2640 → 2833), auction (depth.ts 285), cull (animal-care.ts 1038), `send_to_processing` (markets.ts 1533), product sale (`livestockProductGateBlock` registry-livestock-sales.ts 394 → 750, and 1392). **source-verified**, with the fine-propagation exception recorded as WP-11.
- **State-derived `settledLotPriceCents`.** `registry-livestock-sales.ts#sellLivestockProduct` lines 677–701 hands only the catalog base price and grade to `market-sale-paths.ts#settledLotPriceCents`; caller price keys are rejected (518–530) and attestation keys echoed (487–515). **source-verified.**
- **Residual gap:** the standing-duty writer (WP-09) still stamps `feed`/`water` care without this backing. WP-01 is resolved for the tool path, not globally.

### WP-03 — resolved

- `src/farmbench/engine/livestock-processing.ts` line 481: `export const DELIVERY_WELFARE_FLOOR = WELFARE_MINIMUM_STANDARD;` (imported from `livestock-welfare.ts`, which re-exports the canonical constant from `livestock-constants.ts#WELFARE_MINIMUM_STANDARD`). No local duplicate floor remains; gate usages at lines 975 and 1134–1135 consume the canonical value. **source-verified.**

### WP-08 — still open

- Verified unchanged; recorded above as a current Low finding rather than resolved.

## Non-findings deliberately not raised

- **Caller price/grade trust at sale:** rejected or echoed everywhere checked (`PRODUCT_PRICE_ARGS`, `ignoredCallerArgs`, `ignoredArgs`, `REJECTED_PRICE_ARG_KEYS`). No defect found.
- **Duplicate registrations / placeholder shadows:** `TOOL_BY_NAME` throws on duplicates at construction; each named tool has one registry entry. `get_welfare_report` is a single read entry in `animalCareEntries`.
- **Integer head/inventory, partial-sale rollback, receivable settlement, repeated shearing, recovery after welfare rejection:** all have explicit guards at the symbols cited in stages 4–7. No defect found.
- **Runtime success:** not claimed anywhere; no probe was run.

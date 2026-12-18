# Findings and fixes: grazing disaster aid

Evidence: **source-verified**. No runtime probe was run; no dispatcher path is claimed to succeed. Severity ranking: Critical → High → Medium → Low. Every finding has an exact file/symbol fix and a positive and negative regression scenario.

## GD-H1 (High) — Aid kind is a caller label, not a state-bound entitlement

- **Where:** `src/farmbench/tools/registry/disaster-aid.ts#claim_disaster_aid` (`:93-99` reads `kind`; `:154-159` picks `requiredDocuments` from `KIND_DOCUMENTS[aidKind]`; `:159-163` picks pool) and `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (`:2176-2245` records no `kind`).
- **Why it matters:** the caller chooses whether a qualifying forage loss draws `6,000c/acre` from the grazing pool or `12,000c/acre` from the feed pool. No persisted pasture/grazing record decides the kind. This is exactly the "second copy of feed aid" the entity audit is meant to rule out.
- **Fix:** add `kind` to `AidFiling` and require it at `file_disaster_aid_documents`; derive it from state (a persisted pasture/grazing assignment on a field ⇒ `grazing`, a filed feed inventory ⇒ `feed`) and reject a caller `kind` that disagrees; in `evaluateDisasterAid`, stop trusting `input.kind` for the rate/pool — read the kind from `filing.kind` and use `aidRequiredDocuments(filing.kind)`.
- **Positive regression:** a pasture-backed filing resolves to `grazing`, claim pays from `funds['grazing_disaster']` at 6,000c/acre.
- **Negative regression:** a caller passes `kind='grazing'` for a filing whose state evidence is feed-only → `INVALID_LOSS`/`UNVERIFIED_DOCUMENT`, nothing posts.

## GD-H2 (High) — Document ids self-attest the pasture loss

- **Where:** `src/farmbench/tools/registry/logistics.ts#file_disaster_aid_documents` (`:2185-2206` validates only id membership; `:2227-2245` writes the strings) and `src/farmbench/engine/disaster-aid.ts#recordAidFiling` (`:90-130` stores them verbatim).
- **Why it matters:** `pasture_records` and `loss_evidence` can be filed with no pasture assignment, no grazing record and no loss artifact in state; the claim then "verifies" by comparing the caller's echoed strings to the stored strings.
- **Fix:** before `recordAidFiling`, resolve each id to persisted evidence — `pasture_records` requires an active pasture/grazing assignment (`state.fields[].pastureAcres` or the grazing seam) on the named field; `loss_evidence` requires the active event on the loss day plus a recorded field/livestock loss; `feed_inventory` requires a feed lot. Return `MISSING_DOCUMENT`/`UNVERIFIED_DOCUMENT` with the enabling tool when the backing record is absent.
- **Positive regression:** a filing naming a field with a real pasture assignment and the active drought event succeeds.
- **Negative regression:** `documents=['pasture_records','loss_evidence']` on a farm with no pasture record returns `UNVERIFIED_DOCUMENT` and no filing is stored.

## GD-H3 (High) — Claim acres are caller-declared, not state pasture acreage

- **Where:** `src/farmbench/tools/registry/logistics.ts:2184` and `:2209-2215` (`acres` from input, capped only by `farmAcreageForAid`); `src/farmbench/engine/disaster-aid.ts#farmAcreageForAid:132-141`; `src/farmbench/tools/registry/disaster-aid.ts:139-143` (`verifiedAcres = min(acres, filing.acres, field.acres)`).
- **Why it matters:** the ceiling is all field + pasture acres, not the grazeable acres the grazing program covers. A caller can price a whole-farm loss at the grazing rate with no pasture, and the claim-time `min` still starts from the caller number.
- **Fix:** derive `acres` at filing from the persisted pasture assignment for the named field (sum of `field.pastureAcres` / grazing seam units), echo any caller acres in `ignoredArgs`, and have `evaluateDisasterAid` compare against that state value rather than `input.acres`.
- **Positive regression:** a 40-acre pasture field yields a 40-acre filing and a 240,000c claim at 6,000c/acre.
- **Negative regression:** `acres=400` on a 40-acre pasture farm is clamped/refused with `INVALID_ACRES` and `maxAcres=40`.

## GD-M1 (Medium) — 45-day lag clamped to day 365

- **Where:** `src/farmbench/engine/disaster-aid.ts#evaluateDisasterAid:542` — `dueDay: Math.min(365, input.reportedDay + DISASTER_AID_LAG_DAYS)`.
- **Why it matters:** a day-350 claim is due day 365 (15 days later), not day 30 of the next year. The 45-day receivable lag is silently truncated, contradicting the published rule and the "survives the year boundary" gate.
- **Fix:** compute the absolute due day `state.clock.yearIndex * 365 + input.reportedDay - 1 + DISASTER_AID_LAG_DAYS` and return both `dueYearIndex` and `dueDay` (1-based within year), mirroring `apply_grant`'s `dueDayRaw` split in `programs.ts:663-666`; drop the `Math.min(365, ...)`.
- **Positive regression:** a day-350 claim yields `dueYearIndex = yearIndex + 1`, `dueDay = 30`.
- **Negative regression:** the returned due absolute day is always ≥ the filed absolute day + 45.

## GD-M2 (Medium) — Severe forage hazards are absent from the aid allowlist

- **Where:** `src/farmbench/engine/disaster-aid.ts#FORAGE_DISASTER_EVENTS:13-20` vs `src/farmbench/catalog/data/events/events.json` — `severe_drought` (`:311-318`, p=0.10), `heat_dome` (`:167-174`, p=0.1667) and `blizzard` (`:275-282`, p=0.25`) are missing.
- **Why it matters:** the highest-severity/highest-probability weather hazards cannot trigger aid, while milder `drought`/`heat_wave`/`cold_snap` can. Forage-loss coverage is systematically biased toward the less severe events named in the allowlist.
- **Fix:** add the three ids to `FORAGE_DISASTER_EVENTS` (or derive the allowlist from catalog entries tagged with a forage/livestock `affected_systems` flag) and keep `eventCoversLossDay` as the single gate.
- **Positive regression:** an active `severe_drought` on the loss day permits `file_disaster_aid_documents`.
- **Negative regression:** an unrelated event such as `theft` still returns `UNLINKED_EVENT`.

## GD-M3 (Medium) — Re-filing backdates changed acres and documents to the original filing day

- **Where:** `src/farmbench/engine/disaster-aid.ts#recordAidFiling:117-125` — `next = {...recorded, filedDay: earliestFiledDay}` replaces the whole record while keeping the first filed day.
- **Why it matters:** after an on-time filing, a second filing with larger acres or different documents inherits the original `filedDay`, so newly asserted evidence is backdated inside the 30-day notice window. (The notice clock itself is correctly protected; see Resolved below.)
- **Fix:** on a repeat filing, either refuse with `ALREADY_FILED` (preferred for a one-shot claim) or preserve `prior.acres`/`prior.documents` and record the new values with their real `state.clock.day`, never with `earliestFiledDay`.
- **Positive regression:** the first on-time filing is accepted and a genuine correction within the window is recorded with its true day.
- **Negative regression:** a post-window re-filing that raises acres keeps the original 40-acre record (or is refused), not a backdated 200-acre record.

## GD-L1 (Low) — Grazing filing must also carry the feed document

- **Where:** `src/farmbench/tools/registry/logistics.ts:2227-2236` requires all of `REQUIRED_AID_DOCUMENTS`; `src/farmbench/engine/disaster-aid.ts#aidRequiredDocuments:240-245` already defines the correct kind-specific pair.
- **Why it matters:** the filing path demands `feed_inventory` for a grazing claim, coupling the two aid kinds at the evidence boundary.
- **Fix:** add `kind` to the filing tool and validate against `aidRequiredDocuments(kind)` (`feed_inventory` or `pasture_records`, plus `loss_evidence`) instead of the union.
- **Positive regression:** a grazing filing with `pasture_records` + `loss_evidence` succeeds.
- **Negative regression:** a grazing filing missing `pasture_records` returns `MISSING_DOCUMENT`.

## GD-L2 (Low) — `get_disaster_aid_status` hides active events before filing

- **Where:** `src/farmbench/engine/disaster-aid.ts#disasterAidStatus:288-301` filters to events with a filing; `src/farmbench/tools/registry/quotes.ts#getDisasterAidStatus:920-926` advertises "active eligible events".
- **Why it matters:** the read tool's description promises pre-filing discovery but returns an empty event list until a filing exists. Discovery currently depends on `get_events` (`events.ts:49`), which is live but not named from the status tool.
- **Fix:** return two lists — `activeEvents` (qualifying events covering the current day, no filing required) and `filings` (current behaviour) — and set `enablingTool: 'file_disaster_aid_documents'` on each active event.
- **Positive regression:** with an active drought and no filing, the status tool lists the drought event and its enabling tool.
- **Negative regression:** an off-event or expired event is not listed.

## GD-L3 (Low) — Status recovery cap uses filed acres, claim cap uses verified acres

- **Where:** `src/farmbench/engine/disaster-aid.ts#disasterAidStatus:318` uses `disasterRecoveryCapCents(filing.acres)`; `#evaluateDisasterAid:503` uses `disasterRecoveryCapCents(input.acres)` where `input.acres = verifiedAcres = min(acres, filing.acres, field.acres)` (`registry/disaster-aid.ts:139-143`).
- **Why it matters:** a status readout can advertise a larger cap than the claim will allow when a `fieldId` constrains acres, so the agent plans against a misleading ceiling.
- **Fix:** derive one verified acreage helper (state-backed) used by both `disasterAidStatus` and `evaluateDisasterAid`.
- **Positive regression:** with a 40-acre filing on a 25-acre field, both status and claim report a cap of `25 × 12,000c`.
- **Negative regression:** status cap never exceeds the claim cap for the same event/field.

## GD-L4 (Low) — Non-crop insurance is outside the shared disaster recovery cap

- **Where:** `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss:1442-1521` and `src/farmbench/engine/non-crop-insurance.ts` contain no `disasterRecoveryPaidCents`/`disasterRecoveryKey` reference; contrast `src/farmbench/engine/finance/insurance-night.ts#disasterRecoveryRoomCents:141-175` for crop cover.
- **Why it matters:** crop indemnity is bounded by prior aid, but a non-crop indemnity on the same event can be paid in full, so combined recovery is not capped at one ceiling.
- **Fix:** route `claimPayoutCents` through the same `disasterRecoveryRoomCents` helper (or a shared recovery ledger) before posting the non-crop indemnity, and echo any caller loss hint as ignored.
- **Positive regression:** a non-crop claim on an event with no aid pays its documented indemnity.
- **Negative regression:** after a grazing claim exhausts the shared cap, a non-crop claim on the same event pays `0` with `INSURANCE_CLAIM_BLOCKED`.

## Resolved since prior audit (do not re-report as open)

All items below were historical leads from the matching audit / prompt notes and were re-derived from current source.

| Prior item | Current status | Source |
|---|---|---|
| Grazing has its own rate and pool | **Resolved** — `grazing: 6_000` / `1_500_000`, distinct from feed, reusing one constants table | `engine/disaster-aid.ts#DISASTER_AID_RATES_CENTS:23-28`, `#DISASTER_AID_POOLS_CENTS:36-41`; `tools/registry/programs.ts:109-121` |
| Event-kind membership enforced on claim path | **Resolved** — `eventCoversLossDay` gates both filing and claim | `engine/disaster-aid.ts:143-166`, `:401-409`; `tools/registry/logistics.ts:2216` |
| Dedupe by kind/event/field/year | **Resolved and tighter than noted** — `disasterAidDedupeKey(eventId, yearIndex)` is event+year only, so one event cannot pay twice under any kind or field | `tools/registry/disaster-aid.ts:72-78`, `:248-256` |
| Once-only `grantReceiptsNight` settlement | **Resolved** — `settlement:grant:<id>:<yearIndex>` once key plus scheduled-item removal | `engine/finance/transfers-night.ts:279-298`; `engine/finance-system.ts:174` |
| `REPLANT_SEED_UNITS` / `REPLANT_YIELD_FACTOR` / `applyReplantFieldCompletion` back the post-disaster replant seam | **Resolved** — constants at `engine/emergency-response.ts:168-170`, helper at `engine/water-operations.ts:844-859` with a live caller at `:872` | as cited |
| GD-01 notice laundering | **Resolved for the notice clock** — earliest `filedDay` retained and later-loss-day re-filing refused; only the residual backdating of acres/documents remains (GD-M3) | `engine/disaster-aid.ts#recordAidFiling:101-118` |
| GD-02 recovery cap across buckets and later crop insurance | **Resolved** — farm-level `disaster_recovery:` key and `disasterRecoveryRoomCents` cap crop indemnity against prior aid; only non-crop cover remains (GD-L4) | `engine/disaster-aid.ts:177-184`; `engine/finance/insurance-night.ts:141-175`, `:389-421` |
| GD-09 duplicated rate/pool | **Resolved** — both program definition and claim handler read the shared constants | as cited above |
| GD-06 hidden active events | **Partly resolved** — `get_events` discloses active events; the status tool's pre-filing gap is re-scoped as GD-L2 | `tools/registry/events.ts:45-98` |

Open caveats re-verified unchanged: GD-03 lag clamp → GD-M1; GD-04 self-attested documents → GD-H2; GD-05 feed document for grazing → GD-L1; GD-07 raw caller acres → GD-H3; GD-08 aid-event allowlist gap → GD-M2.

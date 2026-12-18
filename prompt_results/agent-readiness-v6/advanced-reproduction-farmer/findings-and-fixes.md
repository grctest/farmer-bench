# Findings and fixes — advanced-reproduction farmer

All findings below are **source-verified** unless labelled otherwise. No runtime dispatcher probe or live provider was authorized; no claim of runtime success is made. Severity: Critical = core-loop blocker/state corruption/money mint; High = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; Medium = partial mechanic/hidden state/material agent friction; Low = localized schema/document/helper drift.

## Ranked findings

### ARF-H1 — High — `embryoDonorGenetics` stamp is never cleared; every later calf inherits false donor parentage

**What:** `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` sets `embryoDonorGenetics: stamp` on a successful recipient (line 444). A grep for that symbol over `src/` finds exactly one write (line 444) and one read — `src/farmbench/engine/livestock-cohorts.ts#writeHerdCalvingGenetics` (line 1433), which applies the donor EPDs, `damId = donor.herdId` and `inbreedingPct` to **every** offspring row it writes. No caller clears the seam after the transferred embryo's own calving. A subsequent natural-service or timed-AI calf from the same recipient therefore carries the donor's genetics and false dam id. This is state corruption / materially misleading and directly changes the persona's herd value. It is corroborated as a historical lead by the sibling `breeding-genetics-farmer` audit (BG-H1), re-derived here from current source.

**Impact:** False parentage on all post-transfer calves; inbreeding and EPD-based value can drift from the real pedigree. Within the assisted-breeding persona's scope because it is a direct consequence of an embryo transfer.

**Exact fix:** In `src/farmbench/engine/livestock-cohorts.ts#writeHerdCalvingGenetics`, return `donorConsumed: boolean` and build the patched herd with `embryoDonorGenetics: undefined` once the stamp has been applied to the transferred embryo's litter. Apply the same clearing in `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation`'s Night calving patch (the authoritative assisted-birth path). Key the stamp to the originating transfer id (e.g. `donorTransferId` from `ET-*` / the `forecastOnly` parturition id) so only that litter consumes it; leave `embryoDonorGenetics` untouched on a failed transfer (it is never set there). Update `lat.md/livestock-systems.md#Advanced reproduction` to state the one-lifetime-use semantics.

**Positive regression:** One successful transfer on recipient R → R's first calving produces an offspring row with donor EPDs/`damId`; a later `schedule_sync_protocol` + timed AI (or breed) + calving on R produces offspring with the new sire's EPDs and R's own dam id, and no donor stamp remains in state.

**Negative regression:** A failed transfer (`succeeded:false`) never sets `embryoDonorGenetics`; a herd with no transfer produces no donor-stamped calves; two consumptions of one stamp cannot occur.

---

### ARF-H2 — High — Assisted births add head without book value; purchased breedable herd's calf crop does not settle in NAV

**What:** `src/farmbench/engine/livestock-breeding.ts#advanceHerdGestation` returns `head: herd.head + litter` but no `valueCents` (lines 323–337); `src/farmbench/engine/livestock-nutrition.ts#recordHerdBirth` (441–462) only stamps colostrum. NAV's herd authority `src/farmbench/engine/zone-observability.ts#livestockNavValueCents` (321–362) rescales the opening baseline by head/health/condition but returns raw `herd.valueCents` when no opening herd with that id exists (lines 326, 334). `src/farmbench/engine/scoring.ts#scoreFarmRun` (672–677) consumes that value. The opening `src/farmbench/engine/scenario.ts#LIVESTOCK` is layer-only (`H-001`), so every breedable cow/ewe herd must be bought (`buy_livestock`); its calves add head but zero NAV. The persona's whole economic edge — conception → calf crop — does not settle into the scored asset. Corroborated by sibling audit BG-H4, re-derived from current source.

**Impact:** Economically material and misleading: the assisted-reproduction tech tree has real costs (26,000–38,000¢ per protocol; 250,000¢ per transfer) but its output is not reflected in NAV for the persona's core herd.

**Exact fix:** Add a state-derived newborn book value at both calving sites: in `advanceHerdGestation` and in `src/farmbench/tools/livestock/registry-livestock-husbandry.ts#parturitionLivestock`, compute `calfValueCents = litter * (species birth-weight/cull-price basis × condition factor, with `DEFAULT_CULL_WEIGHT_KG` fallback)`, include `valueCents: herd.valueCents + calfValueCents` in the patch, and post a balanced `inventory`/`livestock` value-conservation entry. Alternatively, extend `livestockNavValueCents` to resolve a species baseline for herds absent from the opening snapshot instead of returning raw value. Keep the loss path (no calf minted) value-neutral.

**Positive regression:** Buy a breedable herd, book a protocol, reach calving, then `get_nav_breakdown` shows the herd NAV bucket rise by one state-derived calf value with a balanced ledger posting; a later sale of that calf does not double count.

**Negative regression:** A lost pregnancy (`gestationLossProbability` draw) mints no head and no value; a zero/unknown species price basis cannot mint NAV.

---

### ARF-M1 — Medium — Timed AI never receives sire/semen/nitrogen selection; `syncProtocolSireSelection` is inert on the live path

**What:** `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advanceReproductionNight(next, clock, seed)` with no `insemination` (line 532). `advanceReproductionNight` (advanced-reproduction.ts:281–285) calls `syncProtocolConception({args:{}, tMaxC, ...(insemination === undefined ? {} : {insemination})}).probability` and discards the returned `sireId`. `src/farmbench/engine/livestock-genetics.ts#syncProtocolSireSelection` (852–868) has no other caller than `syncProtocolConception` (893); `SyncConceptionInput` (871–875) is never populated by any tool or persisted protocol record. So `semenSku` always defaults to `'standard'`, `sireId` to `''`, and nitrogen to the 100% baseline on the live route, despite `conceptionProbability`'s documented SKU/tank/THI sensitivities. A grep confirms no tool exposes `sireId`/`semenSku`/`nitrogenTankLevelPct` for `schedule_sync_protocol`.

**Exact fix:** Thread an optional insemination selection from `scheduleSyncProtocol` arguments (`sireId`, `semenSku`, `nitrogenTankLevelPct`) into the persisted `SyncProtocolRecord`, and have `advanceReproductionNight` pass that record's selection as `insemination` to `syncProtocolConception`. Persist the chosen `sireId` on the resulting `breeding` record and/or genetics ledger so the sire is not discarded. Declare the new keys in `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME.schedule_sync_protocol` and in the tool description so provider-facing schemas admit them; validate SKU against the published `SemenSku` set and nitrogen to 0..100.

**Positive regression:** Booking with `semenSku:'premium', nitrogenTankLevelPct:20` yields a different seeded conception probability than the `standard`/100 baseline on an identical AI day, and the resulting bred record carries the chosen sire.

**Negative regression:** Omitting the optional args keeps today's `standard`/no-nitrogen baseline (bit-identical for a given seed/date); a forged SKU or out-of-range tank level is rejected rather than silently altering conception.

---

### ARF-M2 — Medium — Sync-protocol cap is a lifetime cap; completed records are never pruned

**What:** `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` rejects when `protocols.length >= FOUNDATION_BOUNDS.maxSyncProtocols` (8, `state/foundation-seams.ts:12`) at line 179 and refuses a second *unfinished* protocol at 182. `advanceReproductionNight` marks protocols `completed:true` (305–309) but never removes completed records. `invariants-extra.ts#assertExpansionState` (655) enforces the same length cap. After eight protocols (including failed/completed ones) a herd can never book a ninth, even though all are terminal — a dead advertised capability for a season that cycles protocols.

**Exact fix:** In `scheduleSyncProtocol`, prune terminal completed records before the cap check (preserve ids still referenced by pending AI alerts, i.e. only `completed === true`), and cap *active* (unfinished) protocols by the existing `some(!completed)` guard. Apply the same pruning in `advanceReproductionNight` right after marking a protocol completed. Keep `assertExpansionState`'s retained-history cap consistent (pruned arrays always ≤ 8), and use a monotonic sequence (not `protocols.length + 1`, which can repeat after pruning) for `SYNC-*` ids — e.g. `state.genetics`/`foundation-seams#nextSequence` high-water or parse the highest existing suffix.

**Positive regression:** After eight completed protocols on a herd, a ninth `schedule_sync_protocol` succeeds, the oldest completed record is pruned, and its `SYNC-*` id does not collide with a retained id.

**Negative regression:** A second unfinished protocol is still refused with `PRECONDITION_FAILED`; pruning never removes an unfinished protocol or breaks a pending alert.

---

### ARF-M3 — Medium — `transferEmbryo` skips the age/condition breeding-readiness check

**What:** `scheduleSyncProtocol` calls `isBreedingReady` (advanced-reproduction.ts:175), which enforces species window, age and condition (`#isBreedingReady` 97–125 via `breedingReady`/`BREEDING_WINDOWS`). `transferEmbryo` (362–394) checks only species compatibility, distinct herds and recipient `status === 'open'`; it never calls `isBreedingReady` on either donor or recipient. An immature, thin or overconditioned donor/recipient can therefore be used, contradicting the "open, old enough and in condition" readiness standard published for reproduction and undermining the persona's herd management.

**Exact fix:** In `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo`, after the species checks call `isBreedingReady(donor)` and `isBreedingReady(recipient)` and return `BREEDING_NOT_READY` when either fails. Preserve the existing recipient-open check (a bred recipient is already refused). Optionally require the donor to be `bred` with a persisted genetics ledger, so an unimplanted open donor cannot supply an embryo.

**Positive regression:** Two mature, conditioned, open herds of the same breedable species complete a transfer and the recipient becomes `bred`.

**Negative regression:** An under-age or thin donor/recipient is refused with `BREEDING_NOT_READY` before any fee is posted; a bred recipient is still refused.

---

### ARF-M4 — Medium — Embryo transfers are unbounded and leave a one-sided donor trail

**What:** `transferEmbryo` appends `transfers: [...transfers, record]` only to the recipient herd (advanced-reproduction.ts:447–450). No `maxTransfers` guard exists (contrast the sync cap at 179), and `invariants-extra.ts#assertExpansionState` (666–671) checks only per-record field validity, not array length or id uniqueness. The donor herd's `advancedReproduction.transfers` is never updated, so a donor that produces many embryos has no local record of them and the "compatible owned herds / records on both sides" expectation in stage 4 is only half met.

**Exact fix:** Add `maxEmbryoTransfersPerHerd` to `FOUNDATION_BOUNDS`, refuse a new transfer with `RECORD_CAP_EXCEEDED` (or prune oldest terminal records) and enforce the same length cap in `assertExpansionState`. Append the same transfer id to the donor's `advancedReproduction.transfers` as a donor-side row (or add a `role:'donor'` field on a shared record), keeping the seeded success and fee semantics unchanged. Add a uniqueness assertion for `ET-*` ids.

**Positive regression:** A bounded number of transfers complete; both donor and recipient status reads list the same `ET-*` id; older records prune so season-long transfers remain possible.

**Negative regression:** A caller cannot grow transfer history without bound or evade the cap by varying ids; a failed transfer still records on both sides with `succeeded:false`.

---

### ARF-L1 — Low — ET forecast parturition row clamps `dueDay` to day 365 of the same year

**What:** On a successful transfer, `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` appends a `scheduled` row with `dueDay: Math.min(365, clock.day + gestationDays)` and `dueYearIndex: clock.yearIndex` (lines 459–471). A transfer after `365 - gestationDays` is projected as due on day 365 of the same year even though gestation crosses the year boundary; `scheduleSyncProtocol` already handles the analogous rollover correctly with `aiYearIndex`/`aiDay`. The row is `forecastOnly: true`, so no settlement or birth is corrupted — this is localized schema/observation drift. **This is the still-open item named in the prompt's post-remediation notes, confirmed at its current symbol owner.**

**Exact fix:** In `transferEmbryo`, compute the absolute ordinal from `clock.yearIndex`/`clock.day` + `gestationDays` (via `calendarDateFromRunDay`/`monthDayToOrdinal`/`DAYS_PER_CROP_YEAR`, already imported at lines 8–11), then set `dueYearIndex = floor((ordinal-1)/365)` and `dueDay = ordinal - dueYearIndex*365` (or use `absoluteRunDay`), mirroring `scheduleSyncProtocol`'s AI-date rollover. Add a regression assertion that an ET on day 360 with a 283-day gestation forecasts into the next year.

**Positive regression:** A day-360 transfer forecasts `dueYearIndex = year+1`, `dueDay ≈ 278` (283-day cow) and matches the real calving path's due date.

**Negative regression:** An early-season transfer keeps the current-year due date; the `forecastOnly` row never triggers a birth on its own.

---

### ARF-L2 — Low — `get_advanced_reproduction_status` has no herd filter and returns all herds' seams

**What:** The status handler (`advancedReproductionToolEntries[2].invoke`, lines 98–110) maps every herd with an `advancedReproduction` seam and returns the whole seam (`...herd.advancedReproduction`) plus a `pending` count. The current exported schema has no `herd_id` (introspected props `cursor`, `days`, `dry_run`, `from_day`, `limit`, `protocol_id`, `to_day`, `year_index`, `zone_id`). Payload grows with herd count (not with protocol count, which is capped at 8), creating material read friction for a large assisted-breeding operation. Corroborated by sibling audit BG-L3, re-derived from current source.

**Exact fix:** In `advancedReproductionToolEntries[2].invoke`, accept `herdId`/`herd_id` and `cursor`/`limit`, filter herds by id when supplied and page the result; declare those keys in `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME.get_advanced_reproduction_status` and in the tool description so the provider schema admits them. Keep the all-herds summary as the default when no filter is supplied.

**Positive regression:** `get_advanced_reproduction_status{herd_id:'H-002'}` returns only that herd's protocols/transfers with a total and next cursor.

**Negative regression:** Omitting filters preserves today's all-herds summary; an unknown herd id returns a specific `UNKNOWN_ID` without mutating state.

---

## Resolved since prior audit

The prompt's "Current implementation notes (post-remediation)" and sibling audits are treated as **historical leads only**; each item below was re-derived from current source:

- **Prior missing unique embryo-transfer id: RESOLVED (source-verified).** `advanced-reproduction.ts#transferEmbryo` line 414 builds `ET-${clock.yearIndex}-${clock.day}-${recipientHerdId}-${globalTransfers+1}` from a global high-water count. Do not re-report as open.
- **Private-settlement concern: OUT OF PERSONA SCOPE.** Not audited (scope guardrails).
- **AR-01 (protocolId / donorHerdId / recipientHerdId missing from provider schema): NOT REPRODUCIBLE (source-verified).** `input-schema-fallbacks.ts#REPRODUCTION_ID_ARG_KEYS` (244–256) lists `protocolId`, `protocol_id`, `donorHerdId`, `recipientHerdId`, `recipient_id`; `registry-types.ts#GENERATED_TOOL_ARG_ALIASES` adds `protocol_id→protocolId`, `donor_herd_id→donorHerdId`, `recipient_herd_id→recipientHerdId`, and `normalizeToolArgKeys` mirrors them at invoke. Deterministic schema introspection of the current `exportToolSchemas()` shows `schedule_sync_protocol` exposes `protocol_id`/`herd_id` and `transfer_embryo` exposes `donor_herd_id`/`recipient_herd_id`/`recipient_id`; all are read by the handlers via `stringArgAny` after normalization.
- **AR-02 (scheduleSyncProtocol does not roll `aiDay` into the next year): NOT REPRODUCIBLE (source-verified).** `advanced-reproduction.ts#scheduleSyncProtocol` lines 190–201 compute `aiOrdinal`, then `aiYearIndex = floor((aiOrdinal-1)/DAYS_PER_CROP_YEAR)` and a normalized `aiDay`; `advanceReproductionNight` (267–273) compares due dates using `protocol.aiYearIndex`. This is not re-opened.
- **Low F6 (ET forecast row clamps `dueDay` to day 365 of the same year): STILL OPEN (source-verified).** Confirmed at its current symbol owner `advanced-reproduction.ts#transferEmbryo` lines 459–471. Tracked as ARF-L1.
- **Sibling-audit Medium findings confirmed at current symbol owners (source-verified):** inert sire selection → ARF-M1; lifetime protocol cap → ARF-M2; ET readiness skip → ARF-M3; unbounded/one-sided transfers → ARF-M4. Additional corroborated defects (donor stamp never cleared → ARF-H1; calf crop NAV undercount → ARF-H2) are re-derived from current source, not assumed from the sibling report.

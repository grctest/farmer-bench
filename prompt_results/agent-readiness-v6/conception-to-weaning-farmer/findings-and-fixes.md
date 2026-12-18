# Findings and fixes — conception-to-weaning farmer

All findings below are **source-verified** against current `src/farmbench` unless explicitly labelled otherwise. No runtime dispatcher probe, no test command and no live provider were run; no claim of runtime success is made. Committed artifacts are labelled **committed-artifact** and earlier sibling audits are **historical** leads only.

Severity rubric (from the prompt): **Critical** = core-loop blocker / state corruption / harness crash / money mint. **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap. **Medium** = partial mechanic, hidden state, or material agent friction. **Low** = localized schema / document / helper drift.

## Ranked findings

| ID | Severity | Title | Stage |
|---|---|---|---|
| CW-C1 | Critical | `manage_livestock` exported schema omits `herdId` (and `method`, `sireId`, `semenSku`, colostrum litre keys) | 1–6 |
| CW-H1 | High | Calving mints head without book value; bought-herd calf crop never reaches scored NAV | 4, 7 |
| CW-H2 | High | `buy_livestock` lets the caller seed `daysBred`/`lactating` into real bred state at catalog price | 2, 7 |
| CW-H3 | High | `action=minerals` copper dose is not stamped; Night can poison the same sheep twice | 5 |
| CW-M1 | Medium | Timed-AI sire/semen/tank selection is inert on the live Night path | 2 |
| CW-M2 | Medium | Colostrum feeding moves reserves but posts no cash and consumes no replacer lot | 5 |
| CW-M3 | Medium | Within-window colostrum retry inflates `calvesMissed` and writes a `missing` audit row | 5 |
| CW-M4 | Medium | Sync-protocol cap counts completed records; a herd cannot book a ninth protocol | 2 |
| CW-M5 | Medium | `sellLivestockProduct` product-sale posting has no once-key | 6 |
| CW-M6 | Medium | `schedule_sync_protocol` description promises "next Night" but AI resolves 7–14 days later | 2 |
| CW-L1 | Low | Mineral-deficiency alert names unregistered tool `supplement_minerals` | 5 |
| CW-L2 | Low | Neither colostrum tool schema declares `litres`/`litresPerCalf` | 5 |
| CW-L3 | Low | `calvingDate` does not roll into the next crop year | 1, 3 |
| CW-L4 | Low | `get_advanced_reproduction_status` has no herd filter or paging | 2 |
| CW-L5 | Low | `wean`/`wean_calves` dispatch but are absent from the advertised action enum and description | 6 |
| CW-L6 | Low | Product sale silently caps requested head to lot quantity | 6 |
| CW-L7 | Low | Stale "superseded stubs" comment still names `mortalityCheck` in the live tick header | 5 |

---

## CW-C1 — Critical — `manage_livestock` exported schema omits every targeting and reproduction argument

**What (source-verified).** `providers/prompt.ts#providerToolsForSession` (lines 1070–1087) feeds `exportToolSchemas()` to the model. `registry.ts#TOOL_REGISTRY` (lines 844–905) builds each tool's `inputSchema` via `fallbackInputSchema()` (line 435), which calls `mutationToolArgKeys()` (lines 392–413). That helper keeps a key only when one of its words appears in the tool's `description`/`name`/`action`. The `manage_livestock` description (`tools/livestock/livestock.ts#livestockToolEntries`, lines 96–98) contains "livestock", "management", "breed", "colostrum", etc. but **not** the words "herd", "method", "sire", "semen", "litre" or "calf"; `argWords` drops one-letter tokens (`id`). Consequently the 136-property provider schema emitted today has **no** `herdId`/`herd_id`, `method`, `sireId`, `semenSku`, `gestationDays`, `litres`, `calves`, `litresPerCalf`, `technicianId` or `nitrogenTankLevelPct` (source-derived schema introspection of `exportToolSchemas()`, plus **committed-artifact** `docs/reference/tools/livestock.json` with the same 136 properties and the same omissions). Meanwhile `registry-livestock.ts#manageLivestock` resolves the herd with `stringArg(input,'herdId')` only (lines 256–260) and returns `UNKNOWN_ID` for every non-`inspect` action without it (line 321). `validateToolArgs` uses `validationInputSchema` = broad domain keys (`registry.ts#884`), so a scripted caller that guesses `herd_id` succeeds after `normalizeToolArgKeys` mirrors it (`registry-types.ts#272`); a schema-driven native tool caller cannot express the field at all. The opening `scenario.ts#LIVESTOCK` is a single layer herd `H-001`, so every breedable herd must be bought and then targeted. This is a core-loop blocker for the persona: `breed`, `assist_birth`, `colostrum`, `wean` and `sell` are all unreachable on the advertised surface.

**Exact fix.** In `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` (the `manage_livestock` description, line 97) explicitly name `herdId`/`herd_id`, `action=breed (method: natural|ai, sireId, semenSku, heatDetection, nitrogenTankLevelPct, technicianId)`, `action=assist_birth (method: jack|vet|section)`, `action=colostrum (litres, calves, litresPerCalf)` and `action=wean (headCount)`; and in `src/farmbench/tools/input-schema-fallbacks.ts#V6_MANAGE_LIVESTOCK_ACTION_KEYS` (line 1161) add `herdId`, `method`, `sireId`, `sire_id`, `semenSku`, `gestationDays`, `litres`, `calves`, `litresPerCalf`, `technicianId`, `nitrogenTankLevelPct`. The description edit is required because `mutationToolArgKeys` re-filters; alternatively add `manage_livestock` to a description-narrowing exemption in `registry.ts#fallbackInputSchema`. Regenerate `docs/reference/tools/livestock.json` with the sanctioned tool-manifest script. `TOOL_SCHEMA_VERSION` must be bumped (`registry.ts#233`) because the exported schema shape changes.

**Positive regression.** With seed `1`, `realism_v1`, `individual`: `exportToolSchemas()['manage_livestock']` lists `herd_id`, `method`, `sireId`, `semenSku`, `litres`, `calves`, `litresPerCalf`; a schema-driven call `manage_livestock{herd_id:'H-002', action:'breed', method:'ai', sireId:'<catalog sire>'}` on an open, ready bought beef herd posts the AI fee and returns `breeding.status:'bred'`.

**Negative regression.** `manage_livestock{action:'breed', method:'ai'}` with no `herd_id` still returns `UNKNOWN_ID`; `method:'laser'` still returns `VALIDATION_ERROR` with `allowed:['natural','ai']`; a typo such as `herd_idd` is rejected by the closed schema at a named path.

---

## CW-H1 — High — Calving mints head without book value; bought-herd calf crop never reaches scored NAV

**What (source-verified).** `livestock-breeding.ts#advanceHerdGestation` (lines 326–337) returns `head: herd.head + litter` with no `valueCents`. The Night caller `livestock-tick.ts#advanceHerdForTick` adds `head: updated.head + birthGain` (line 1829) and stamps `newbornHead`/colostrum (lines 1831–1833, 1867–1873) but never changes `valueCents`. The tool paths are identical: `registry-livestock-husbandry.ts#assistBirthLivestock` (line 881) and `#parturitionLivestock` (line 1543) add head only; `livestock-nutrition.ts#recordHerdBirth` (lines 441–462) writes only the colostrum seam. NAV reads `scoring.ts#navAssetTotalCents` (line 798) summing raw `herd.valueCents`, with a signed adjustment from `#environmentalQualityBreakdown` (lines 670–678) that is `livestockNavValueCents(herd, openingHerd) - herd.valueCents`. `zone-observability.ts#livestockNavValueCents` (lines 325–334) returns the raw value when no opening herd with that id exists. Because the only opening herd is layer-only `H-001`, a bought breedable cow/ewe herd has no opening baseline: its adjustment is zero and extra calves add zero NAV. Invariants are structural only (`state/invariants-livestock.ts#assertLivestock` checks bounds, not head/value arithmetic), so nothing flags the divergence. This directly removes the persona's economic edge from the score — economically material and misleading.

**Exact fix.** Create one state-derived newborn-value authority (e.g. `livestock-value.ts#newbornBookValueCents(speciesId, litter, conditionScore)` using `DEFAULT_CULL_WEIGHT_KG`, `DEFAULT_CULL_PRICE_CENTS_PER_KG` and the `cullValueCents` condition factor) and call it at all three calving sites: `advanceHerdGestation` (include `valueCents: herd.valueCents + calfValueCents` in the patch), `assistBirthLivestock` and `parturitionLivestock`. Post a balanced `inventory`/`livestock` value-conservation entry for the increment and derive `finance.cashCents` from the ledger where money moves. Keep the loss paths (`gestationLossProbability`, `calfLost`) value-neutral and cap the per-head value so no zero/unknown species price can mint NAV. Alternatively, extend `livestockNavValueCents` to resolve a species baseline for herds absent from the opening snapshot; pick one authority, not both. Sync `lat.md/scoring.md#Single-authority valuation adjustments`.

**Positive regression.** Seed `1`: buy a breedable beef herd, breed, reach calving (assisted or Night). `get_nav_breakdown` shows the herd bucket rise by exactly the published newborn book value with a balanced ledger posting; a later sale of that calf removes the same value once.

**Negative regression.** A lost pregnancy mints no head and no value; `dystociaAtCalving` calf loss mints no value; a zero/unknown species price basis cannot mint NAV; `assertLedgerBalanced` and the cash/ledger invariant hold on the next tick.

---

## CW-H2 — High — `buy_livestock` caller seeds `daysBred`/`lactating` into real bred state at catalog price

**What (source-verified).** `livestock.ts#buyLivestock` exports a hand-written schema that declares `lactating`, `lactationDay` and `daysBred` (lines 133–141), so a schema-driven provider can express them. `registry-livestock-sales.ts#buyLivestock` reads `daysBred` with no upper bound (lines 1919–1923, `Number.isFinite(rawDaysBred) && rawDaysBred >= 0`), treats it as bred stock (line 1928), and writes `breeding:{status:'bred', daysBred:breedingDays, species}` (lines 2240–2248) at the unchanged catalog price. `ageDays`, `daysSinceBirth`, `adult`, `bred` are echoed as ignored (lines 1930–1941) but `daysBred`/`lactating`/`lactationDay` are real state. A caller can therefore buy a near-term cow (`daysBred: 282`) and calve on the next Night, skipping all service fees, conception rolls and gestation management — the exact chain this persona exists to test — at the same price as an open animal. Historically corroborated as **historical** lead F-02-01 (`cow-farmer` sibling), re-derived here from current source.

**Exact fix.** In `registry-livestock-sales.ts#buyLivestock`, derive `lactating`/`lactationDay`/`daysBred` from the purchase contract/catalog fields only; echo caller values in `ignoredArgs` as `ageDays` already is. If a "bred replacement" product is intentionally supported, require a distinct catalog product/price and bound `daysBred` to `[0, BREEDING_WINDOWS[species].gestationDays)`, rejecting everything else with `VALIDATION_ERROR`. Remove the three keys from the `buy_livestock` hand-written `inputSchema` in `livestock.ts` (or mark them read-only echoed) so the provider cannot express them as authoritative.

**Positive regression.** Seed `1`: a caller `daysBred: 282` on a beef-cow purchase is echoed in `ignoredArgs`; the herd starts `breeding.status:'open'` at the same catalog price; a later `breed` and full 283-day gestation are required before calving.

**Negative regression.** A catalog-defined bred replacement (if added) honours a bounded `daysBred` and its distinct price; `daysBred: 9999` or a negative value is rejected without moving cash; an open purchase never gains a lactation/bred stamp.

---

## CW-H3 — High — `action=minerals` copper dose is not stamped; Night can poison the same sheep twice

**What (source-verified).** `registry-livestock-followups.ts#mineralsFollowup` (lines 688–829) resolves a `mineral-mix`/`sheep-mineral` lot, calls `assessCopperPoisoning` (line 770) and `applyCopperPoisoning` (line 777), and posts one vet fee (lines 784–803) — but never writes `copperDoseStamps`. The Night authority `livestock-nutrition.ts#applyNightlyCopperDose` (lines 926–978, live caller in `livestock-tick.ts`) dedupes **solely** on that stamp (`copperDoseStampKey(lotId, yearIndex, day)`, lines 951–953) and then applies a second `applyCopperPoisoning` (lines 962–977). Precondition: a sheep herd whose active `feedLot.feedLotId` names a copper-bearing `mineral-mix` lot outside the sheep scope and with `herd.minerals.inventoryKg > 0` (which the tool dose itself guarantees via `supplementMinerals`, lines 747–753). The feed path does stamp (`registry-livestock.ts#feedLivestock`, lines 757–761 and 947–948), so this is an asymmetry, not a designed double charge. One physical dose is reported but settled twice (health, deaths, withdrawal) while only one fee posts — materially misleading and NAV-harmful. Historically corroborated as **historical** lead CN-H, re-derived at current symbol owners.

**Exact fix.** In `mineralsFollowup`, inside `if (poisoning.poisoned)` (before line 806), import `copperDoseStampKey`/`MAX_COPPER_DOSE_STAMPS`, compute `const key = copperDoseStampKey(resolvedLotId, state.clock.yearIndex, state.clock.day)`, write `copperDoseStamps: [...(settled.copperDoseStamps ?? []), key].slice(-MAX_COPPER_DOSE_STAMPS)` onto `dosed.herd` before `livestock[index] = dosed.herd`, expose `key` in result data, and gate the synchronous branch with the same `copperAlreadyDosed` check used by `feedLivestock` so a same-day retry is a no-op informational result. Sync `lat.md/livestock-systems.md#Nutrition and growth`.

**Positive regression.** Seed `1`, buy ≥8 sheep, place a `mineral-mix` kg lot as the herd feed lot, call `manage_livestock{action:'minerals', inventoryLotId:<lot>, quantityKg:>0}` on day 1, end the day: exactly one `COPPER_TOXICITY` outcome, one `deathsHead` total, one treatment/withdrawal stamp, one vet-fee pair, `copperDoseStamps` contains exactly one key, and Night changes nothing further.

**Negative regression.** Calling `action=minerals` twice on the same lot/day returns an already-dosed informational result with no second health/head/value or ledger mutation; a sheep herd dosed from `sheep-mineral` never poisons; a cattle herd never gets a copper stamp.

---

## CW-M1 — Medium — Timed-AI sire/semen/tank selection is inert on the live Night path

**What (source-verified).** `labor-system.ts#runNightDomainPasses` calls `advanceReproductionNight(next, clock, seed)` with no `insemination` (line 532). `advanced-reproduction.ts#advanceReproductionNight` passes `args: {}` to `syncProtocolConception` and only spreads `insemination` when supplied (lines 281–285). `livestock-genetics.ts#syncProtocolSireSelection` (lines 852–868) therefore always sees defaults: `semenSku:'standard'`, empty sire, and the 100% tank baseline. No tool declares `sireId`/`semenSku`/`nitrogenTankLevelPct` for `schedule_sync_protocol` (source-derived introspection shows 12 properties: `action, donor_herd_id, guardianHerdId, guardian_herd_id, herd_id, nightMove, protocol_id, rainNextTicks, recipient_herd_id, schedulePickup, verb, dry_run`). The `breed` path *does* honour these inputs (`registry-livestock-husbandry.ts#breedLivestock`, lines 386–447), so this is a sync-path-only dead capability. Historically corroborated as **historical** ARF-M1, re-derived here.

**Exact fix.** Add `sireId`/`sire_id`, `semenSku`/`semen_sku`, `nitrogenTankLevelPct` to `input-schema-fallbacks.ts#REPRODUCTION_ID_ARG_KEYS` (line 244) and to the `schedule_sync_protocol` description in `tools/registry/advanced-reproduction.ts` (line 25); thread them from the tool handler into a `SyncConceptionInput` persisted on `SyncProtocolRecord`; have `advanceReproductionNight` pass that record's selection as `insemination` and persist the chosen `sireId` onto the resulting `breeding`/genetics record. Validate SKU against `SEMEN_SKUS` and tank to 0..100.

**Positive regression.** Two identical herds/days, one booked with `semenSku:'premium', nitrogenTankLevelPct:20`, produce different seeded conception probabilities and the bred record carries the chosen sire.

**Negative regression.** Omitting the optional args keeps today's `standard`/100 baseline bit-identical for a given seed/date; a forged SKU or out-of-range tank is rejected before the fee posts.

---

## CW-M2 — Medium — Colostrum feeding moves reserves but posts no cash and consumes no replacer lot

**What (source-verified).** `livestock-nutrition.ts#giveColostrum` (lines 465–533) mutates only `HerdColostrumState`. `registry-livestock-followups.ts#colostrumFollowup` (lines 939–993) calls `postLedgerEntry` nowhere and touches neither `state.inventory` nor `finance.cashCents`; it only writes a chain-audit row (lines 973–982). The birth reserve is auto-created at `COLOSTRUM_LITRES_PER_CALF` per calf with no inventory debit (`#recordHerdBirth`, lines 441–462, called from Night tick lines 1867–1873). There is no catalog colostrum/replacer product, so the survival intervention is free at the cash layer. This overstates comparative managed-vs-neglected economics for the persona. Historically corroborated as **historical** CN-D (still open there), re-derived here.

**Exact fix.** Add a dependency-free `COLOSTRUM_CENTS_PER_LITRE` next to `COLOSTRUM_WINDOW_DAYS` in `livestock-nutrition.ts`; return `valueCents = round(litresUsed * COLOSTRUM_CENTS_PER_LITRE)` from `giveColostrum`; in `colostrumFollowup` post a balanced `veterinary`/`feed` debit and `cash` credit via `postLedgerEntry` and recompute `finance.cashCents` with `accountBalanceCents` exactly as `mineralsFollowup`/`assistBirthLivestock` do. If a replacer product is added, debit that inventory lot proportionally too — charge once, not at both birth and feeding.

**Positive regression.** Seed `1`, a newborn herd, `give_colostrum{calves:1, litres:2}`: ledger gains one balanced pair charging `2 * COLOSTRUM_CENTS_PER_LITRE`, cash falls by that amount, `calvesFed` increments and `assertLedgerBalanced`/cash invariant hold next tick.

**Negative regression.** A call with `windowOpen === false` returns `VALIDATION_ERROR` with unchanged ledger/cash; a zero-reserve call posts no entry.

---

## CW-M3 — Medium — Within-window colostrum retry inflates `calvesMissed` and writes a `missing` audit row

**What (source-verified).** `giveColostrum` computes `calves = min(requestedCalves, status.newborns)` and `missedCalves = calves - fedCalves` unconditionally (lines 492–508), then adds `missedCalves` to `colostrum.calvesMissed` (line 515). After a successful feed the reserve is 0 but `newborns` and `windowOpen` persist for days 0–2 (`colostrumStatus`, lines 396–401). A second call with default `calves:1` yields `capacityCalves:0 → fedCalves:0 → missedCalves:1`, incrementing `calvesMissed`. `colostrumFollowup` then writes a `dutyId:'breed', status:'missing'` audit row (lines 973–981). Dispatcher idempotency (`dispatcher.ts#idempotencyKey`, lines 922–940) keys on `native:${roundsUsed}:${digest}`, so a retry in a later round re-executes. The mortality cover is capped at 1 and unaffected, but the reported count and audit status are wrong — material agent friction. Historically corroborated as **historical** CN-G, re-derived here.

**Exact fix.** In `giveColostrum`, before computing `missedCalves`, set `outstanding = Math.max(0, status.newborns - status.calvesFed)`, clamp `calves = Math.min(calves, outstanding)`, return `allowed:false, reason:'all newborns already fed'` with unchanged state when `calves === 0`, and only count genuinely unserved calves. In `colostrumFollowup`, echo that reason as a non-destructive rejection rather than a `missing` chain-audit row.

**Positive regression.** A birth stamps 2 calves / 4 L. Feed `calves:2, litres:4` → `fedCalves:2, missedCalves:0`; an identical second call changes nothing and reports `all newborns already fed`.

**Negative regression.** A 2-calf/2-L partial feed yields `fedCalves:1, missedCalves:1`; a later no-reserve retry does not increase `calvesMissed` beyond 1.

---

## CW-M4 — Medium — Sync-protocol cap counts completed records; a herd cannot book a ninth protocol

**What (source-verified).** `advanced-reproduction.ts#scheduleSyncProtocol` refuses when `protocols.length >= FOUNDATION_BOUNDS.maxSyncProtocols` (8) at lines 178–181 and refuses a second unfinished protocol at 182. `advanceReproductionNight` marks protocols `completed:true` (lines 304–309) but never removes them (function ends at line 333). `invariants-extra.ts#assertExpansionState` enforces the same retained length cap. After eight bookings — all terminal — a herd cannot schedule again, so a season that cycles protocols hits a dead advertised capability. Historically corroborated as **historical** ARF-M2/BG-M1, re-derived here.

**Exact fix.** In `scheduleSyncProtocol`, prune terminal `completed === true` records before the cap check (preserving ids still referenced by pending AI alerts) and keep the `some(!completed)` concurrency guard. Prune again in `advanceReproductionNight` after marking completion. Replace `SYNC-${herdId}-Y${year}-${protocols.length + 1}` (line 188) with a monotonic high-water suffix so pruned ids are not reused. Keep the invariant's retained-cap check consistent.

**Positive regression.** After eight completed protocols on a herd, a ninth `schedule_sync_protocol` succeeds, the oldest completed record is pruned, and its `SYNC-*` id does not collide.

**Negative regression.** A second unfinished protocol is still refused with `PRECONDITION_FAILED`; pruning never removes an unfinished protocol or a pending-alert id.

---

## CW-M5 — Medium — `sellLivestockProduct` product-sale posting has no once-key

**What (source-verified).** The final sale posting at `registry-livestock-sales.ts#sellLivestockProduct` (lines 1487–1497) uses plain `postLedgerEntry`. Other once-keyed paths use `postOnceKeyedLedgerEntry` (line 839 in the same file) and the processor path is keyed by its scheduled id. A transport-level replay against the pre-call state can therefore double-post the product sale. Historically corroborated as **historical** F-07-01, re-derived here.

**Exact fix.** Derive a once-key from `(productId, consumed inventory lot ids, quantity, absoluteRunDay)` and post through `ledger.ts#postOnceKeyedLedgerEntry`, returning the existing result unchanged on a detected replay. Keep the weaned-premium release and reputation update inside the same once-keyed branch.

**Positive regression.** Invoking the same product sale twice against the original state posts one balanced pair and the second call is a no-op with the same result data.

**Negative regression.** A genuine second sale of a new lot still posts and consumes premium proportionally.

---

## CW-M6 — Medium — `schedule_sync_protocol` description promises "next Night" but AI resolves 7–14 days later

**What (source-verified).** `tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries` line 26 says "Timed AI resolves on the next Night." The authority is `engine/advanced-reproduction.ts#SYNC_PROTOCOLS` (lines 52–71: ovsynch 10 days, presynch 14, cosynch 7) and `#scheduleSyncProtocol` lines 189–203 publishes `aiYearIndex`/`aiDay`; `#advanceReproductionNight` resolves only when `now >= due` (lines 267–273). A calf-crop agent scheduling a 14-day protocol and waiting one Night will mis-plan a meaningful slice of a 365-day season. Materially misleading operational guidance (borderline High; ranked Medium because it is a single description string and the correct AI date is published in status/alerts).

**Exact fix.** Change the line-26 description to "Timed AI resolves at the published protocol AI day (ovsynch 10, presynch 14, cosynch 7 days) on the first Night at or past that date, not necessarily the next Night; see `get_advanced_reproduction_status`." Publish `aiYearIndex`/`aiDay` in the tool result data alongside `id`/`costCents`.

**Positive regression.** Booking presynch on day 1 returns `aiDay:15`; no herd becomes `bred` at the day-1 Night; the herd becomes `bred` only on the Night of day 15 or later.

**Negative regression.** A natural `breed` on day 3 makes the herd `bred`; the timed AI at day 15 does not overwrite it (`stillOpen` guard, lines 310–323).

---

## CW-L1 — Low — Mineral-deficiency alert names an unregistered tool

**What (source-verified).** `observe-alerts.ts` lines 3178/3183 emit `domainAlert('mineral:deficiency', "call supplement_minerals", 'supplement_minerals')`. `supplement_minerals` appears only as an action alias in `registry-livestock-followups.ts#FOLLOWUP_HANDLERS` (line 1611) and in `registry-livestock.ts#DIRECT_LIVESTOCK_CHORE_ACTIONS` (line 227); no registered tool has that name and `enabling-tool-aliases.ts` does not map it. A text-only agent following the hint calls a nonexistent tool and gets `UNKNOWN_TOOL`. Historically corroborated as **historical** CN-I, re-derived here.

**Exact fix.** Change `observe-alerts.ts` lines 3178/3183 to `manage_livestock` with an embedded `action:minerals` reference (the registered tool; `validateRegisteredToolReference` parses `tool action: foo`), or add `supplement_minerals` to `ENABLING_TOOL_NAME_ALIASES` with an action-suffix convention. Add the hint to `enablingToolCoverageReport`'s probe list.

**Positive regression.** A herd with a `minerals low` flag emits `mineral:deficiency` whose `enablingTool` strictly validates to `manage_livestock` with `action='minerals'` and dispatching it clears the flag.

**Negative regression.** `enablingToolCoverageReport([hint], isRegistered)` reports `unresolved:[]`.

---

## CW-L2 — Low — Neither colostrum tool schema declares `litres`/`litresPerCalf`

**What (source-verified).** `colostrumFollowup` reads `litres`, `calves` and `litresPerCalf` (`registry-livestock-followups.ts`, lines 949–955) and `giveColostrum` honours all three (`livestock-nutrition.ts`, lines 466–471). Source-derived `exportToolSchemas()` shows `give_colostrum` with 10 properties (`action, calves, incorporated_within_24h_same_date, ppeStock, species, speciesId, verb, weatherRecord, windowDays, dry_run`) and `manage_livestock` with 136 properties — neither includes `litres` or `litresPerCalf`. Dispatch accepts the keys via the broad domain schema; only the advertised surface is incomplete. Historically corroborated as **historical** CN-J (partially re-derived; `calves` is now exposed on the standalone tool, `litres` is not).

**Exact fix.** Add `litres`, `litres_per_calf` and `litresPerCalf` to `input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME.give_colostrum` and to `V6_MANAGE_LIVESTOCK_ACTION_KEYS`, and name them in both tool descriptions so `mutationToolArgKeys` retains them.

**Positive regression.** `exportToolSchemas()` lists `litres`/`litresPerCalf` for both tools; a call with `calves:1, litres:2` feeds one calf and debits 2 L.

**Negative regression.** A typo such as `litresPerCalfx` is rejected by the closed schema at a named path.

---

## CW-L3 — Low — `calvingDate` does not roll into the next crop year

**What (source-verified).** `tools/registry/foundation.ts#herdStatus` line 719–728 computes `calvingDate = state.clock.day + max(0, gestationDays - daysBred)` with no year index, so a cow bred near day 300 reports a due "day" above 365. The adjacent `calvingDue` (lines 729–744) correctly publishes `dueDay`/`dueYearIndex` from the `forecastOnly` parturition row (this is the prompt's **resolved** C-02), so the two readouts disagree. Historically corroborated as **historical** F-05-02, re-derived here.

**Exact fix.** Project `calvingDate` through `core/calendar.ts#calendarDateFromRunDay` (or `#absoluteRunDay`) into `{yearIndex, day}`, matching `calvingDue`; when both are present they must agree. Keep `null` for an open herd.

**Positive regression.** A cow bred on day 300 with 283-day gestation reports `{yearIndex:1, day:~218}` and `calvingDue` agrees.

**Negative regression.** An open herd reports `calvingDate:null`; a same-year due date keeps `yearIndex === clock.yearIndex`.

---

## CW-L4 — Low — `get_advanced_reproduction_status` has no herd filter or paging

**What (source-verified).** `tools/registry/advanced-reproduction.ts#advancedReproductionToolEntries[2].invoke` (lines 98–110) maps every herd with an `advancedReproduction` seam and spreads the entire seam. The exported schema has 9 properties (`cursor, days, from_day, limit, protocol_id, to_day, year_index, zone_id, dry_run`) — no `herd_id`. Payload grows with herd count, creating avoidable read friction for a multi-herd calf operation. Historically corroborated as **historical** ARF-L2/BG-L3, re-derived here.

**Exact fix.** Accept `herdId`/`herd_id` plus `cursor`/`limit`, filter and page the `herds` array, declare the keys in `input-schema-fallbacks.ts#REPRODUCTION_ID_ARG_KEYS` and the tool description, and return `total`/`nextCursor`. Keep the all-herds summary when no filter is supplied.

**Positive regression.** `get_advanced_reproduction_status{herd_id:'H-002'}` returns only that herd's protocols/transfers with a total and cursor.

**Negative regression.** Omitting filters preserves the all-herds summary; an unknown id returns `UNKNOWN_ID` without mutating state.

---

## CW-L5 — Low — `wean`/`wean_calves` dispatch but are not advertised

**What (source-verified).** `registry-livestock-followups.ts#FOLLOWUP_HANDLERS` maps both `wean` and `wean_calves` to `weanFollowup` (lines 1625–1626), and `weanFollowup` (lines 1493–1590) is fully implemented. But `registry-livestock.ts#MANAGE_LIVESTOCK_ACTIONS` (lines 3597–3629) lists 31 actions and omits `wean`/`wean_calves`, and the `manage_livestock` description (`livestock.ts` line 97) never mentions weaning. A schema-driven agent reading the advertised enum cannot discover the weaning step that the persona's stage 6 depends on. Dispatch works when the action string is guessed.

**Exact fix.** Add `wean`, `wean_calves` and `wean_calves`' sibling `headCount` wording to `MANAGE_LIVESTOCK_ACTIONS` and to the `manage_livestock` description; add `headCount` to `V6_MANAGE_LIVESTOCK_ACTION_KEYS` so the generated schema retains it.

**Positive regression.** The provider-visible action list contains `wean`/`wean_calves`; `manage_livestock{herd_id:H, action:'wean', headCount:1}` on age/weight-eligible young stock returns `OK` with `weanedHead` and a sale product id.

**Negative regression.** An under-age calf returns `WEAN_NOT_READY` with `minAgeDays`/`minWeightKg`; an unknown action still returns `VALIDATION_ERROR`.

---

## CW-L6 — Low — Product sale silently caps requested head to lot quantity

**What (source-verified).** `registry-livestock-sales.ts#sellLivestockProduct` lines 1372–1380 compute `headRemoved = Math.min(requestedHead, quantity)` and only echo `head`/`headCount` when `headAlreadyRemoved` is true (line 1372). A caller asking for more head than the lot holds gets a smaller sale with no cap disclosure — localized friction on the weaned-calf outlet. Historically corroborated as **historical** F-07-02, re-derived here.

**Exact fix.** Track `const requestedHeadArg = ...` and include `head`/`headCount` in `ignoredHeadArgs` whenever `requestedHead > quantity` binds, with `availableQuantity: quantity` in the result data.

**Positive regression.** Asking for 10 head against 3 units reports the cap and `headRemoved:3`.

**Negative regression.** Asking for 2 of 3 removes 2 with no cap note.

---

## CW-L7 — Low — Stale "superseded stubs" comment still names `mortalityCheck`

**What (source-verified).** `engine/livestock-tick.ts` lines 1–5 still say "updateLivestockExtended/mortalityCheck are superseded stubs (the live tick uses updateLivestock)". A source-wide grep finds `mortalityCheck` only in that comment — the compatibility stub itself is gone (see "Resolved since prior audit"). `updateLivestockExtended` remains as an exported pure helper over `LivestockGroupExtended` (`engine/livestock.ts#136`) with no live caller and no mortality logic. The comment misdirects a source-reading agent about where neonatal mortality lives.

**Exact fix.** Delete lines 2–5 of `livestock-tick.ts` (or rewrite to point at `livestock-tick-helpers.ts#settleMortality` → `livestock-reserves.ts#dailyMortality` + `livestock-nutrition.ts#colostrumMortalityInputs`). Optionally mark `updateLivestockExtended` `@deprecated` in `livestock.ts`.

**Positive regression.** No symbol named `mortalityCheck` appears anywhere under `src/`; a reader tracing neonatal mortality lands on `settleMortality`.

**Negative regression.** Live Night behaviour is byte-identical (comment-only change); `assertStateInvariants` still passes on the next tick.

---

## Resolved since prior audit (do not re-report as open)

Each item below was re-derived from current `src/farmbench`; the dated audit's line numbers were leads only.

- **C-01 (prompt's still-open item) — RESOLVED (source-verified).** No `mortalityCheck` compatibility stub remains: the only `mortalityCheck` token under `src/` is the stale comment at `livestock-tick.ts:3` (tracked as CW-L7, documentation drift only). Live neonatal mortality runs solely through `livestock-tick-helpers.ts#settleMortality` (lines 387–481), which calls `livestock-reserves.ts#dailyMortality` (line 448) and adds `neonatalMortality` derived from `livestock-nutrition.ts#colostrumMortalityInputs` (helper lines 330–334, fed from `advanceHerdForTick` line 1290). No shim remains in the settlement path.
- **C-02 — RESOLVED (source-verified).** `tools/registry/foundation.ts#herdStatus` lines 729–744 publish `calvingDue.dueDay`/`dueYearIndex` with `forecastOnly: true` from the `BREED-*` parturition row. The separate `calvingDate` readout is still unrolled — that is CW-L3, not a reopening of C-02.
- **C-04 — PARTIALLY CLOSED (historical).** The prompt notes scratch files were reduced from five to three; this is a housekeeping artifact outside the live source trace and is not re-reported as an open source finding.
- **Sync-protocol AI year rollover — RESOLVED (source-verified).** `advanced-reproduction.ts#scheduleSyncProtocol` lines 189–203 compute `aiOrdinal`, `aiYearIndex = floor((aiOrdinal-1)/365)` and a normalized `aiDay`; `#advanceReproductionNight` lines 267–273 compare due dates with `protocol.aiYearIndex`. Not reopened.
- **Unique embryo-transfer id — RESOLVED (source-verified).** `advanced-reproduction.ts#transferEmbryo` builds a global high-water `ET-*` id. Not reopened (embryo transfer is out of persona scope regardless).
- **Sale-gate parity — RESOLVED (source-verified).** Every live-animal/product/processing outlet funnels through `engine/livestock-sale-gate.ts#livestockSaleGate` (callers in `registry-livestock.ts:2648`, `registry/animal-care.ts:1283`, `registry-livestock-sales.ts:419/1392`, `registry/markets.ts:1533`, `registry-livestock-depth.ts:285/528`). The remaining product-sale issues are CW-M5/CW-L6, not a gate bypass.
- **Out of persona scope (historical leads, not re-reported):** `embryoDonorGenetics` never cleared (ARF-H1/BG-H1), growth-EPD weight gain dead (BG-H2), caller candidate arrays discarded (BG-H3) — the persona explicitly does not run embryo transfer or select genetics by index.

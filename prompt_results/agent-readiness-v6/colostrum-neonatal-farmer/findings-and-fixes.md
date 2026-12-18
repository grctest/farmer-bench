# Findings and fixes — colostrum-and-neonatal farmer

Severity rubric (from the prompt): **Critical** = core-loop blocker, state corruption, harness crash, money mint; **High** = advertised capability dead, materially misleading, economically exploitable, or major compliance gap; **Medium** = partial mechanic, hidden state, or material agent friction; **Low** = localized schema/document/helper drift.

All findings are **source-verified** against current `src/farmbench`. No runtime probe was performed.

## Summary

| ID | Severity | Title | Status |
|---|---|---|---|
| CN-H | High | Mineral-tool copper dose is not stamped, so the Night pass can poison the same sheep flock twice | New |
| CN-D | Medium | Colostrum feeding changes reserve/fed counts but posts no ledger entry and consumes no replacer lot | Still open from prior audit; confirmed |
| CN-G | Medium | A within-window colostrum retry increments `calvesMissed` (non-idempotent) | New |
| CN-I | Low | Mineral-deficiency alert names unregistered tool `supplement_minerals` | New |
| CN-J | Low | `manage_livestock` provider schema omits `litres`/`calves`/`litresPerCalf` for `action=colostrum` | New |

Counts: **1 High, 2 Medium, 2 Low**. No Critical finding.

---

## CN-H (High) — Mineral-tool copper dose is not stamped; Night can double-apply

**Symptom.** `manage_livestock action=minerals` dosed from a cattle `mineral-mix` lot applies `applyCopperPoisoning` synchronously (health/death/value/withdrawal + vet-fee ledger) at `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup` (lines 770–863). Unlike the `feed` path, it never adds a `copperDoseStampKey(lotId, yearIndex, day)` to `herd.copperDoseStamps` (compare `src/farmbench/tools/livestock/registry-livestock.ts#feedLivestock`, lines 755–761 and 945–952). The Night authority `src/farmbench/engine/livestock-nutrition.ts#applyNightlyCopperDose` (lines 926–978, called from `src/farmbench/engine/livestock-tick.ts` lines 1948–1958) keys its dedupe solely on that stamp. Precondition: the herd's active `feedLot.feedLotId` also names a copper-bearing lot outside the sheep scope and `herd.minerals.inventoryKg > 0` (which `supplementMinerals` guarantees after the tool dose). Then the same physical dose is assessed and applied a second time at Night — a second health hit, a second `deathsHead` write-down and a second withdrawal — while only one vet fee is posted. This is materially misleading (one reported dose, two settlements) and harms NAV.

**Exact fix.** In `src/farmbench/tools/livestock/registry-livestock-followups.ts#mineralsFollowup`, inside the `if (poisoning.poisoned)` branch (before the `return` at line 806), add the persisted stamp for the dosed lot, mirroring the feed path:
- import `copperDoseStampKey` and `MAX_COPPER_DOSE_STAMPS` from `src/farmbench/engine/livestock-nutrition.ts`;
- compute `const key = copperDoseStampKey(mineralLotId, state.clock.yearIndex, state.clock.day);` (where `mineralLotId` is the resolved `lotId`);
- write `copperDoseStamps: [...(settled.copperDoseStamps ?? []), key].slice(-MAX_COPPER_DOSE_STAMPS)` into the `dosed.herd` before `livestock[index] = dosed.herd` (line 804–805), expose `dosedHead/deathsHead` unchanged, and include the key in the result data for observability. Also guard the synchronous branch with the same `copperAlreadyDosed` check the feed path uses, so a repeat minerals call on the same lot/year/day is a no-op informational result rather than a second poisoning.
- Update `lat.md/livestock-systems.md#Nutrition and growth` copper paragraph (post-fix doc sync) to state that both mineral and feed paths share the dose stamp.

**Positive regression scenario.** Seed 1, `realism_v1`/`individual`, buy a sheep herd (≥8 head), place a `mineral-mix` kg lot in inventory, set it as the herd feed lot via `manage_livestock action=feed` (without `allowHazard` so the feed path does not pre-stamp), then call `manage_livestock action=minerals` with that `inventoryLotId` and a positive `quantityKg` on day 1. End the day and observe Night. Expected after fix: exactly one `COPPER_TOXICITY` outcome, one `deathsHead` total, one treatment/withdrawal stamp, `copperDoseStamps` contains exactly one `lotId:year-day` key, one vet-fee ledger pair, and no change in `healthPct`/head at Night from copper.

**Negative regression scenario.** Same setup but call `manage_livestock action=minerals` twice on the same day with the same lot. Expected after fix: the second call is refused or returns an already-dosed informational result with no further health/head/value mutation and no second ledger posting; `copperDoseStamps` still has one key. Pre-fix the second call would apply a second synchronous poisoning and Night a third.

---

## CN-D (Medium) — Colostrum has no cash trace (still open from prior audit)

**Symptom.** `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` (lines 465–533) mutates only `HerdColostrumState` (`reserveL`, `calvesFed`, `calvesMissed`, `lastFed*`). `src/farmbench/tools/livestock/registry-livestock-followups.ts#colostrumFollowup` (lines 939–993) does not call `postLedgerEntry`, does not touch `state.inventory`, and does not update `finance.cashCents` — it only writes a chain-audit record. The reserve itself is auto-created at birth (`livestock-tick.ts` lines 1867–1873 → `recordHerdBirth` adds `COLOSTRUM_LITRES_PER_CALF` per calf) with no inventory debit, and there is no catalog colostrum/replacer product to consume. The survival intervention is therefore free at the cash layer, so the persona's comparative economics overstate the value of timely feeding.

**Exact fix.** Add a dependency-free `COLOSTRUM_CENTS_PER_LITRE` constant in `src/farmbench/engine/livestock-nutrition.ts` (alongside `COLOSTRUM_LITRES_PER_CALF`), then in `giveColostrum` return a `valueCents = round(litresUsed * COLOSTRUM_CENTS_PER_LITRE)` and have `colostrumFollowup` post a balanced entry (`veterinary`/`feed` debit, `cash` credit) via `src/farmbench/engine/ledger.ts#postLedgerEntry`, recomputing `finance.cashCents` with `accountBalanceCents` exactly as `mineralsFollowup`/`assistBirthLivestock` do. If a replacer product is added to the catalog, debit the inventory lot proportionally in the same handler; otherwise the ledger debit is the minimum cash trace. Apply the same posting to the auto-stamped birth reserve (`recordHerdBirth` caller in `livestock-tick.ts`) only if the birth is intended to supply a priced input; do not double-charge both birth and feeding.

**Positive regression scenario.** Seed 1, a bred beef cow herd reaching term, call `give_colostrum` inside the window with `calves=1, litres=2`. Expected after fix: `ledger.entries` gains one balanced pair charging `2 * COLOSTRUM_CENTS_PER_LITRE`, `finance.cashCents` falls by that amount, `assertLedgerBalanced` and the cash/ledger invariant still hold on the next tick, and `calvesFed` increments.

**Negative regression scenario.** Call `give_colostrum` with `calves=1` when `colostrumStatus.windowOpen === false` (no birth inside window). Expected after fix: `VALIDATION_ERROR` with unchanged ledger/cash/inventory and no charge; also a call with zero reserve posts no entry (no value consumed).

---

## CN-G (Medium) — Colostrum retry inflates `calvesMissed`

**Symptom.** `src/farmbench/engine/livestock-nutrition.ts#giveColostrum` (lines 492–515) computes `calves = min(requestedCalves, status.newborns)` and `missedCalves = calves - fedCalves` unconditionally. After a successful feed, `reserveL` is 0 but `newborns` is still N and `windowOpen` remains true for days 0–2. A second within-window call with default `calves=1` yields `capacityCalves=0`, `fedCalves=0`, `missedCalves=1`, and increments `herd.colostrum.calvesMissed` even though no calf was actually missed. `colostrumFollowup` then writes a chain-audit `dutyId:'breed', status:'missing'` on the retry. Dispatcher dedupe (`src/farmbench/runner/dispatcher.ts#idempotencyKey`) only caches identical name/args/phase/day calls with a shared `callId`; a retry in a later round without `callId` or with different args re-executes. The mortality cover (`calvesFed/newborns`) is capped at 1 and so is unaffected, but the reported count and audit status are wrong — material agent friction.

**Exact fix.** In `giveColostrum`, before computing `missedCalves`, skip the missed accounting for already-fed calves: compute `outstanding = Math.max(0, status.newborns - status.calvesFed)`, set `calves = Math.min(calves, outstanding)` (and `0` when `outstanding <= 0`), and return `allowed: false` with reason `'all newborns already fed'` when `calves === 0`, leaving state unchanged. Alternatively make `missedCalves` count only genuinely unserved calves and write `calvesMissed` from the difference between `newborns` and `calvesFed`, never incrementing it on a no-reserve retry. Update `colostrumFollowup` to echo that reason as a non-destructive rejection code rather than a `missing` audit row.

**Positive regression scenario.** A birth stamps 2 calves / 4 L. Call `give_colostrum` once with `calves=2, litres=4`: `fedCalves=2`, `missedCalves=0`, `calvesFed=2`. Call again within the window with the same args: no state change, `calvesMissed` stays 0, result reports `all newborns already fed`.

**Negative regression scenario.** A birth stamps 2 calves but only 2 L of reserve (partial feed). Call `give_colostrum` with `calves=2`: `fedCalves=1`, `missedCalves=1` (a genuine shortfall). A later retry after no replenishment must not increase `calvesMissed` beyond 1.

---

## CN-I (Low) — Mineral-deficiency alert names an unregistered tool

**Symptom.** `src/farmbench/engine/observe-alerts.ts` lines 3176–3186 emits `domainAlert('mineral:deficiency', "call supplement_minerals", 'supplement_minerals')`. `supplement_minerals` is only an action alias in `src/farmbench/tools/livestock/registry-livestock-followups.ts#FOLLOWUP_HANDLERS` (line 1611) and a direct-chore action name in `registry-livestock.ts#DIRECT_LIVESTOCK_CHORE_ACTIONS` (line 227); it is **not** a registered tool name (`registry/foundation.ts#PLACEHOLDER_TOOLS`, `w3ReadToolEntries`). `ENABLING_TOOL_NAME_ALIASES` (`src/farmbench/engine/enabling-tool-aliases.ts`) does not map it. An agent following the hint calls a nonexistent tool and gets `UNKNOWN_TOOL`.

**Exact fix.** Change `observe-alerts.ts` lines 3178/3183 to `manage_livestock action:minerals` (the registered tool with an embedded action, which `validateRegisteredToolReference` parses), or add `supplement_minerals: 'manage_livestock'` plus an action-suffix convention to `ENABLING_TOOL_NAME_ALIASES`. Add `supplement_minerals` to the `enablingToolCoverageReport` probe list so a future dead hint fails its check.

**Positive regression scenario.** Seed 1 with a herd carrying a `minerals low` flag; `get_observation` emits `mineral:deficiency` whose `enablingTool` resolves via `validateRegisteredToolReferenceStrict` to registered `manage_livestock` with `action='minerals'`; dispatching that hint succeeds and clears the flag.

**Negative regression scenario.** Alert emitted with an unknown tool name; `enablingToolCoverageReport([hint], isRegistered)` reports `unresolved:['supplement_minerals']`, so the check fails before shipping.

---

## CN-J (Low) — `manage_livestock` provider schema omits colostrum arguments

**Symptom.** `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor('manage_livestock')` uses `TOOL_ARG_KEYS_BY_NAME['manage_livestock']` (raw.tools entry + `WATER_ACTION_ARG_KEYS`) plus `COMMON_TOOL_ARG_KEYS` and `V6_MANAGE_LIVESTOCK_ACTION_KEYS`. The literals `litres`, `calves`, `litresPerCalf` appear only under the standalone `give_colostrum` entry in `input-schema-fallbacks.json`, not under `manage_livestock`, and are not in `COMMON_TOOL_ARG_KEYS`. The `manage_livestock` description advertises `action=colostrum` and `colostrumFollowup` reads those keys, but the provider-visible schema does not declare them. Dispatch still accepts them via the broad `VALIDATION_ARG_KEYS` (`registry.ts#validationSchemaFor`), so the capability is usable only if the agent guesses undeclared keys or switches to the standalone `give_colostrum` tool (which does declare them). Localized schema drift, not a dead capability.

**Exact fix.** Add `litres`, `calves`, `litresPerCalf` (and snake aliases `litres_per_calf` if desired) to the `manage_livestock` entry in `src/farmbench/tools/input-schema-fallbacks.json` (or to `V6_MANAGE_LIVESTOCK_ACTION_KEYS` in `input-schema-fallbacks.ts`), so `fallbackArgKeysFor('manage_livestock')` publishes them and `exportToolSchemas` matches `colostrumFollowup`'s handler surface.

**Positive regression scenario.** Seed 1, a newborn herd; `exportToolSchemas()` entry for `manage_livestock` lists `litres`, `calves`, `litresPerCalf`; calling `manage_livestock action=colostrum herdId=... litres=2 calves=1` validates at dispatch and feeds one calf.

**Negative regression scenario.** A typo such as `litresPerCalfx` is rejected by the closed provider schema with a named path, confirming no silent-ignore regression under `unsupportedToolArgs`.

---

## Resolved since prior audit (do not re-report as open)

Checked against current `src/farmbench`; the dated audit's line numbers were leads only.

- **CN-A — resolved.** `src/farmbench/engine/livestock-nutrition.ts#COLOSTRUM_WINDOW_DAYS = 2` (line 38), `colostrumStatus` window `ageDays>=0 && ageDays<=2` (lines 396–397), and `resetColostrumForYear` (lines 424–438) are live and called by `recordHerdBirth` (line 446).
- **CN-B — resolved.** `mineralStatus` (line 215) is state-derived and published as `minerals` by `src/farmbench/tools/registry/foundation.ts#herdStatus` (line 469); alerts use the same helper (`observe-alerts.ts` line 3176).
- **CN-C — resolved.** `assessCopperRisk` (lines 675–699) and `COPPER_TOXICITY_WITHDRAWAL_DAYS = 28` (line 95) are live in the calculator, read tools, observation and sale gate (`livestock-sale-gate.ts` line 648 → `food-safety.ts#matchingWithdrawalActive`).
- **CN-E — resolved.** Dam-side dystocia risk is published by `foundation.ts#herdStatus` via `damSideDystociaRisk(herd)` (line 409) and consumed by Night `dystociaAtCalving` (`livestock-tick.ts` lines 1006–1022).
- **CN-F — resolved.** Weaned-head accounting feeds sale and NAV: `livestock-sale-gate.ts` publishes `weanedHead`, `weanedCalfProductId` and `navCents: weanedHerdNavCents(herd)` (lines 487–493).
- **CN-D — still open**, confirmed at its current owners `livestock-nutrition.ts#giveColostrum` and `registry-livestock-followups.ts#colostrumFollowup`; re-reported once above with the exact fix, not double counted.

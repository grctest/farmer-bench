# Findings and fixes — body-condition and reserve farmer

All findings are **source-verified** against current `src/farmbench` unless explicitly marked `committed-artifact` or `historical`. No runtime probe, no tests, no live model. Severity scale: Critical / High / Medium / Low as defined in the prompt (§6).

## Resolved since prior audit

These were carried as BC-01 / BC-03 by the prior audit described in the prompt's "Current implementation notes (post-remediation)". They were re-checked against current source and are **not** reported as open.

| Prior ID | Prior claim | Current status (source-verified) |
|---|---|---|
| BC-01 | `feed_livestock` registration/reference and enabling-tool drift | **Resolved.** `grep` for `feed_livestock` across `src/farmbench` returns zero matches. `foundation.ts#herdStatus` alerts name `manage_livestock` (withdrawal, calving, reserve alerts at `:547,557`), `give_colostrum` (`:535`), and `get_observation` (`:521`). `manage_water` is a real single registration (`tools/livestock/livestock.ts:181-199`, order 81.2) forwarding to `manageLivestock` with `action:'water'`, so the frozen-water alert's `enablingTool:'manage_water'` (`livestock-reserves.ts:846,923`) resolves to a registered tool. |
| BC-03 | `cullValueCents` ignored condition / `cull_livestock` used a caller label | **Resolved.** `livestock-breeding.ts#cullValueCents` (`:87-107`) applies `0.6 + (condition-1)/4*0.4`. `animal-care.ts:1360-1365` passes `herd.conditionScore ?? conditionScoreFromHealth(herd.healthPct ?? 100)` — a persisted/state-derived value, not a caller-supplied grade. |

**BC-02 is explicitly re-audited and still open** (see below).

---

## Open findings

### BC-04 — High — `manage_livestock` / `manage_water` exported schemas omit the herd selector and water fill arguments

**Where (exact fix target).** `src/farmbench/tools/registry.ts#mutationToolArgKeys` (`:392-413`) and `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` (`:1401-1420`) / `WATER_ACTION_ARG_KEYS` (`:26-35`), with regenerated artifacts `docs/reference/tools/livestock*.json`.

**Evidence (source-verified).** A read-only `exportToolSchemas()` introspection of current source returned:

| Tool | Provider properties among `{herdId, herd_id, quantityL, waterAction, mode, targetHeadDays, action, tMinC}` |
|---|---|
| `manage_livestock` | `action`, `quantityL`, `waterAction` — **no `herdId` / `herd_id`** |
| `manage_water` | `action`, `waterAction` — **no `herdId`/`herd_id`, no `quantityL`** |
| `track_condition` | `action`, `herd_id` — no `mode` |
| `manage_forage` | `action`, `targetHeadDays` |
| `get_herd_status` | `herd_id`, `detail`, `cursor`, `limit` (hand-written schema) |

Root cause: `mutationToolArgKeys` keeps a generated key only when one of its camel-case words appears in the tool's `description`/`name`/`action`. Both `manage_livestock` and `manage_water` descriptions say "livestock water"/"Livestock enterprise management" but never "herd", so `herdId`/`herd_id` (which `fallbackArgKeysFor` does supply via `COMMON_TOOL_ARG_KEYS`) are filtered out. `manage_water`'s fill arguments (`quantityL`, `tMinC`, `heatedWater`, `troughSpaces`, `flowLpm`) likewise fail the description-word filter even though `waterLivestock` reads them (`registry-livestock.ts:2091-2466`). `track_condition` loses `mode` for the same reason.

**Impact.** The persona's primary loop — `manage_livestock action=reserves|feed|water` and `manage_water` — cannot be invoked with a target herd by a caller that follows only the advertised provider schema. The handler defaults `herdId=''` and returns `UNKNOWN_ID`/`VALIDATION_ERROR` for `feed`/`water`/`reserves`. The capability works only because (a) dispatch validation still admits the keys (`validateToolArgs` broad domain schema — verified: a call with `herd_id:'cow-1'` validates), (b) `normalizeToolArgKeys` mirrors `herd_id→herdId`, and (c) the prompt cheat-sheet `providers/prompt.ts#CORE_TOOL_ARGUMENTS.manage_livestock` explicitly teaches `['action','herd_id']`. A strict schema-only tool caller is broken; the "Exposed" gate fails for the core mutation surface, and the frozen-water alert's enabling tool is unusable as advertised. This is materially misleading (High), not a state-corrupting blocker (not Critical).

**Exact fix.**
1. `src/farmbench/tools/registry.ts#mutationToolArgKeys`: always keep `herdId`/`herd_id` (and `mode` for tools whose handler reads it) in the kept set, regardless of description words — e.g. add a small `ALWAYS_KEEP_MUTATION_KEYS` set consulted before the `argWords` filter.
2. `src/farmbench/tools/input-schema-fallbacks.ts`: extend `WATER_ACTION_ARG_KEYS` with `heatedWater`, `troughSpaces`, `flowLpm` and ensure `quantityL`/`tMinC` survive `mutationToolArgKeys` for `manage_water` (covered by fix 1 plus the description-word allowlist).
3. Regenerate `docs/reference/tools/livestock*.json` committed schema shards.

**Regression scenarios.**
- **Positive:** `exportToolSchemas()` for `manage_livestock` and `manage_water` includes `herd_id` and `quantityL`; a schema-conformant call `{action:'reserves', herd_id:'cow-1'}` and `{herd_id:'cow-1', quantityL:500, waterAction:'fill'}` validates, routes to `manageLivestock`, and changes only the named herd.
- **Negative:** `additionalProperties:false` still rejects an invented key such as `herdName`; a call with no herd selector still returns `UNKNOWN_ID`/`VALIDATION_ERROR` and mutates no state; a `quantityL` above `maximumFillL` is rejected with no cash/reserve change.

---

### BC-02 — Medium — Standard `herdStatus` never exposes worst hunger/thirst tier or affected heads (still open)

**Where (exact fix target).** `src/farmbench/tools/registry/foundation.ts#herdStatus` (`base` object `:446-745`, alerts `:515-570`); optionally wire the dead helpers `src/farmbench/engine/livestock-reserves.ts#herdDetailNutritionStatus` (`:876-901`) and `#nutritionShareAlerts` (`:903-927`).

**Evidence (source-verified).**
- `herdStatus` base publishes `reserves` (cover days, quality/freeze alerts), `conditionScore`, `bcsTrend`, `water`, and `RESERVE_ALERT` messages — but no `worstHunger`, `worstThirst`, `hungryHeads`, `thirstyHeads`, or `affectedHead`.
- `grep` across `src/farmbench` finds **no live callers** of `herdDetailNutritionStatus` or `nutritionShareAlerts`; they are pure helpers with the exact fields the persona needs.
- The only live tier-count disclosure is a Night notice at `livestock.ts:611-625` (`HERD_HUNGER_THIRST` with `${hungryHeads} hungry, ${thirstyHeads} thirsty`), gated to `livestockDetail !== 'herd'` and not present in any observation field. `observe.ts`/`observe-views.ts` contain no `worstHunger`/`worstThirst` strings.
- Engine truth exists: `livestock-reserves.ts#rollupCohortNutritionFlags` (`:593-637`) computes worst tier, counts, prevalence and sorted ids deterministically.

**Impact.** A standard-detail condition watcher sees aggregate cover days and a "feed/water under one day" alert but cannot tell how many head are actually short or whether they are merely hungry/thirsty versus starving/parched. Intervention severity is invisible; this is a Medium observability/hidden-state gap, matching the prior audit's still-open item.

**Exact fix.**
1. In `foundation.ts#herdStatus`, compute a head-share status for every herd from published/deterministic inputs: `needs = [{id:'<herd>', feedNeed: animal.daily_feed_kg_per_head*head, waterNeed: animal.daily_water_l_per_head*head}]`, `usableFeed = reserveQualityReport(...).usableFeedKg`, `usableWater = ...usableWaterL`, then `herdDetailNutritionStatus({herdId, needs, usableFeed, usableWater})`. For `detail='cohort'|'individual'`, use the per-head needs instead.
2. Add `worstHunger`, `worstThirst`, `hungryHeads`, `thirstyHeads`, `affectedHead` to `base`; merge `nutritionShareAlerts(status)` into `base.alerts` with stable ids.
3. Optionally project the same status into `herdDecisionProjection.nutrition` (`observe-alerts.ts:4224-4231`) so `get_observation` agrees with `get_herd_status`.

**Regression scenarios.**
- **Positive:** feed reserve = 0.4 × head-day need and water reserve = 0 → `get_herd_status(herd_id, detail='herd')` returns `worstHunger='hungry'`, `worstThirst='parched'`, `hungryHeads=head`, `affectedHead=head` and a high-severity nutrition alert naming `manage_livestock`/`manage_water`.
- **Negative:** full reserves → `worstHunger/worstThirst='ok'`, `affectedHead=0`, no nutrition alert; a fully fed, healthy herd's golden hash is unchanged (new fields only appear when a shortage exists, or are additive/no-op).

---

### BC-05 — Medium — `track_condition mode=start` seeds an empty history on opening/bought herds

**Where (exact fix target).** `src/farmbench/tools/registry/animal-care.ts#trackCondition` start branch (`:960-963`).

**Evidence (source-verified).** `start` seeds `herd.conditionScoreHistory ?? (herd.conditionScore === undefined ? [] : [herd.conditionScore])`. The default opening state (`engine/scenario.ts` has no `conditionScore` assignment) and `buyLivestock` (`tools/livestock/registry-livestock-sales.ts` has none) leave `conditionScore` undefined, so an opening herd's buffer is seeded empty; `bcsTrend([])` returns `{direction:'steady', slopePerEntry:0, entries:0, note:'too few scores to call a trend'}`. `get_herd_status` does display a health-derived `conditionScore` fallback (`foundation.ts:451-453`), but the trend starts with no real score until `nextBcsHistory` appends at the first Night. By contrast `herd-work.ts#runWeighSession` (`:387-397`) seeds from `conditionScoreFromHealth(weighed.healthPct ?? 100)`.

**Impact.** The persona's headline "early warning from condition trend" has a one-day blind spot at the moment tracking starts, plus a misleading `steady` readout. Medium: partial mechanic / material agent friction, not a corrupted-state blocker.

**Exact fix.** In the start branch, seed from the same fallback as the observer: `herd.conditionScoreHistory ?? [herd.conditionScore ?? conditionScoreFromHealth(herd.healthPct ?? 100)]`. Keep the 14-entry cap (enforced at Night by `nextBcsHistory` and by `assertHerdDepth`). No change to `mode=stop`.

**Regression scenarios.**
- **Positive:** on a fresh opening herd (`conditionScore` absent), `track_condition mode=start` returns `history.length===1` with a finite score in 1–5 and a `bcsTrend` with `entries===1`.
- **Negative:** a herd with an existing 14-entry history is not reseeded or duplicated (history identical after start); `stop` removes the field and the next Night appends nothing (untracked state unchanged).

---

### BC-06 — Low — BCS history records the pre-drift condition while `get_herd_status` publishes the post-drift value

**Where (exact fix target).** `src/farmbench/engine/livestock-tick.ts:1718-1725` (`nextBcsHistory` call) versus `src/farmbench/engine/livestock.ts#updateLivestock` (`:303-314`) and `finalizeHerdTick`'s `thermallyStressed` spread (`livestock-tick.ts:580-604, 1776-1791`).

**Evidence (source-verified).** `herdSufficiency` derives a fresh `conditionScore` each tick (weight/health based + health offset). The tick passes that pre-drift value to `nextBcsHistory` (`:1718-1720`), so the bounded history holds pre-drift scores. `updateLivestock` then applies `conditionDrift` and stores the resulting score on `updated.conditionScore`, which is carried into the persisted herd through `thermallyStressed`. `get_herd_status.conditionScore` therefore reads the post-drift value while `bcsTrend` fits the pre-drift series. The divergence is small (drift delta is +0.02/day or a bounded shortfall penalty, history rounded to 0.1) but the two published numbers are not the same series.

**Impact.** Low: a localized consistency drift between two readouts of the same concept; not an economic or mechanical blocker.

**Exact fix.** Pass the persisted value into history, e.g. `conditionScore: updated.conditionScore ?? conditionScore` at `livestock-tick.ts:1718-1720`, or move `conditionDrift` into `herdSufficiency` so one authority owns both the persisted score and the history entry. Regenerate golden canaries if hashes shift.

**Regression scenarios.**
- **Positive:** after a full shortfall tick, `get_herd_status.conditionScore` equals the last element of `conditionScoreHistory` to 0.1 precision on a tracked herd.
- **Negative:** a fully fed herd with no active penalties keeps a bit-identical history series and golden hash (drift delta unchanged at rounding resolution); untracked herds keep `conditionScoreHistory` absent.

---

## Finding summary

| ID | Severity | Stage(s) | Status |
|---|---|---|---|
| BC-04 | High | 1, 3, 5 | Open |
| BC-02 | Medium | 1, 4 | Open (prior still-open item, confirmed at current owner) |
| BC-05 | Medium | 1, 2 | Open |
| BC-06 | Low | 2 | Open |
| BC-01 | — | 3 | Resolved since prior audit |
| BC-03 | — | 2, 7 | Resolved since prior audit |

Open counts: **High 1, Medium 2, Low 1, Critical 0.**

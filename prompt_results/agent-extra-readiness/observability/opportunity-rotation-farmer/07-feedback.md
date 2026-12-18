# Stage 7 — Feedback

**Stage question:** after acting, does the opportunity feed update to reflect the new state?

## Documented contract

`lat.md/providers.md#Fidelity and perturbation`: "Observability and perturbation change what the model sees, never canonical state." `lat.md/runner-internals.md#Turn transcripts`: `get_observation` with `mode: 'delta'` returns only changes since the last projected view.

## What works

- State is immutable and every handler returns a replacement state, so the observation cache (keyed by state object identity, `observe.ts#cachedObservation`) cannot serve a stale view after an action: a new state object always gets a new cache entry (`lat.md/runner-internals.md#Observation and result caching`).
- `buildObservation` recomputes `opportunities` from the new state every round (4338), so a lever can appear or disappear after an action (e.g. `bees` appears after `manage_bees establish`; `sell_spot` disappears after inventory is sold).
- `get_observation` in full mode returns the new list; `domains` also updates from `activeDomains` (4367).
- The provider loop rebuilds the prompt each round, so the full opportunity list is refreshed in the next prompt (subject to trimming).

## What is broken or missing

### ORF-02 (High) — opportunities bypass the observability fidelity transform

`src/farmbench/runner/observability.ts#applyObservability` (185–275) transforms fields, herds, alerts, notices and activity for `noisy`, `delayed` and `missing`. It never touches `opportunities`:

- `missing` omits whole records from a fixed key set (`MISSING_RECORD_KEYS`, 301–324) that does **not** include `opportunities` (nor `levers`/`opportunityReport` on the tool path).
- `delayed` withholds current-day `notices`, `postings`, `events` (292–298) but not current-day levers.
- `noisy` perturbs soil water, temperature, GDD, herd health and feed (97–149, 326–333) but leaves the lever set exact.

Because each lever is derived from raw state (`dairy` reveals a dairy herd, `bees` an apiary, `pond` ponds, `sell_power_export` a meter/energy site, `sell_ecosystem_credits` verified credits, `sell_certified_produce` a current certification, `pollination_contract` a neighbour beekeeper and a sensitive stand, `advice_sale` a fresh delivered signal), the opportunity list is an exact oracle for those facts even when the corresponding herd/field/notice record was deliberately dropped or noised. The same holds for `get_profit_levers` data: `applyAgentObservability` (`observability.ts` 351–375) is applied by `dispatcher-transcript.ts#observationWithSessionContext` (63–98), but its `MISSING_RECORD_KEYS` projection does not drop `levers` or `opportunityReport`, so the full state-derived list survives at `missing` fidelity.

The prompt already discloses critical alerts that observability hid (`prompt.ts` 544–561, `unobservableCriticalAlerts`), but there is no analogous handling for opportunities. No test covers opportunities under observability (search of `tests/` finds only `applyObservability` tests over fields/herds).

**Fix:** transform opportunities with the same fidelity as the records they derive from. Simplest correct approach: derive the lever list *after* `applyObservability` from the projected observation when possible, or drop/noise levers whose underlying records were dropped/noised and mark them `withheld` rather than silently exact. Add `opportunities`/`levers`/`opportunityReport` to the missing-record policy, and add a test asserting a `dairy` lever cannot appear at `missing` fidelity when its herd record was omitted.

### ORF-12 (Medium) — `observationDelta` never reports opportunity changes

`src/farmbench/engine/observe.ts#observationDelta` (4723–4813) diffs fields, herds, work orders, alerts, notices, deadlines, postings, events and finance. It has no `opportunities` entry and `ObservationDelta` has no opportunity field. `get_observation({mode:'delta'})` therefore reports nothing when the lever list changes after an action; the agent must request a full observation to see rotation. The doc says delta returns "only changes since the last projected `get_observation`", so an omitted section is indistinguishable from "unchanged" to the caller.

**Fix:** add `optionalChanges('opportunities', previous.opportunities, current.opportunities)` (id-keyed) and a `opportunityCountDelta` to the delta shape; include `domains` changes as well, since a pivot's domain activation is exactly the feedback signal the rotation lens needs.

## Verdict

**Partial (ORF-02 High, ORF-12 Medium).** The full-observation feedback loop is sound because state is immutable and the view is rebuilt; the delta channel and the partial-observability channel are not. Under `missing`/`noisy` the feed can disclose more truth than the rest of the observation, and under delta mode it discloses no change at all.

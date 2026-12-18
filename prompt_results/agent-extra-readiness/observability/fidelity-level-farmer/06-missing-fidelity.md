# Stage 6 — Missing fidelity

**Verdict: FAIL.** Missing is the least coherent level: the hidden set is re-drawn every phase, it is bypassed entirely by root-array reads, and the views it does rewrite keep totals and derived fields from the unfiltered world.

## What the docs promise

`lat.md/providers.md#Fidelity and perturbation`: `missing` "drops whole records — a 20% chance per id — from fields, herds, work orders and notices, then republishes corrected counts." The phrase *per id* implies a stable per-entity draw; *corrected counts* implies every dependent count is reconciled.

## What the code does

### Canonical observation (`applyObservability`, `observability.ts` lines 242–275)

- `fields`, `herds`, `workOrders`, `notices` are each filtered by `#withoutRecord` at a 20% rate.
- The omission key is `${observationKey(observation, level)}:${seed}:missing:${level}:${record.id}`, and `#observationKey` includes `observation.tick` (year, run day, phase, tick). The hidden set therefore changes on every phase tick.
- Rewritten after filtering: `fieldCount`, `workOrderIds`, `workOrderCount`, `noticeCount: notices.length`.
- Not rewritten: `noticesDropped`, `actionableNotices`, `capacity.active/queued/paused`, `readiness.herdCare`, `speciesChoreView.due`, `parlourCrew`, `poultryNextActions`, `advisoryProjection.fieldIds/herdIds`, `alerts`, `deadlines`, `settlementBasis.persistedIds`, and every enterprise slice derived from state rather than from the filtered arrays.

`noticeCount` is a particularly visible desync: `buildObservationTail` sets it to the full merged notice count (`observe-views.ts`, line 6036), with `noticesDropped` as the difference to the capped slice (line 5234). Missing replaces it with the length of the *capped and filtered* slice, so `noticeCount + noticesDropped` no longer equals the original total even before any record is omitted.

### Arbitrary read payloads (`applyAgentObservability`, missing branch)

Arrays whose containing key is in `MISSING_RECORD_KEYS` are filtered at 20%. At the root of a payload the key is `'root'`, so root arrays (`get_fields`, `get_notices`, `get_work_orders`, `get_inventory` without paging) are never filtered. For paged payloads (`{items, total, nextCursor, limit}` from `#optionalPage`) `items` is filtered but `total` and `nextCursor` stay as originally reported; the added root note says so explicitly: "Omitted records are excluded from this view; sibling totals remain as originally reported."

**Live-caller chain:** `invokeTool` → `invokeToolDispatch` → `invokeToolCore` → `tool.invoke` (`observeToolEntries`/`optionalPage`) → `observationWithSessionContext` → `applyAgentObservability` → `projectValue`; and `runProviderDay` → `buildDayPrompt` → `applyObservability` → `observationKey`/`withoutRecord`.

## Defects

### FB-02 (High) — missing is bypassed by root-array reads and desyncs totals on paged reads
The dedicated reads expose every record under `missing` (unpaged), and paged reads return a filtered list with an unfiltered `total`/`nextCursor`. An agent can see a field in `get_fields` that `get_observation` claims is missing, and a paged list can claim more rows than it returns. The note's suggestion to "use history tools to recover retained records" is only accidentally true because of the bypass, and the recovery set differs from the omitted set (see FB-03).

### FB-03 (High) — the hidden set is keyed by tick, so records flicker every phase
Because `observationKey` includes `tick`, each record's 20% draw is independent at morning, afternoon, evening and night. Over 365 days a record survives all 1,460 draws with probability `0.8^1460 ≈ 0`, and at any moment the view is a fresh random subset. An agent that saw and acted on field `F-001` in the morning may find it missing in the afternoon and back tomorrow. A stable per-id draw (seed + level + id, optionally day) is what the docs describe.

### FB-08 (Medium) — dependent counts and derived fields stay stale in the canonical view
Concrete examples in one `get_observation` payload after `missing`:

- `capacity.active/queued/paused` still count the unfiltered work orders (`observe-views.ts`, lines 5323–5336).
- `actionableNotices` and `noticesDropped` still describe the unfiltered notice list.
- `advisoryProjection.fieldIds`/`herdIds` list every id, including dropped ones, so the omission is not hiding existence.
- `readiness.herdCare`, `speciesChoreView.due/chores`, `parlourCrew` and `poultryNextActions` may name dropped herds.
- `alerts` and `deadlines` may reference dropped fields, herds or orders, and `settlementBasis.persistedIds` keeps their ids.
- Independent per-record draws break referential integrity: a surviving work order can point at a dropped field, and a surviving field can lose all its orders.
- Because `providers/prompt.ts#visibleToolNames` ranks enabling tools from the *projected* observation, dropping an actionable notice can push its enabling tool out of the 200-name text slice. Native tool schemas still carry it, but a text-only caller may lose the remedy the notice would have named.

### FB-17 (Low) — root-array read results carry no observability metadata at all
`projectValue` returns from the array branch before the root `observability` note is attached (`observability.ts` lines 397–419 vs 461–476), so even when a projection is in force an agent cannot tell from the payload. This is cosmetic beside FB-02 but removes any self-description of the fidelity.

**Fix:** key omission by `seed + level + record.id` (no tick), reconcile container metadata after filtering (`total`, `nextCursor`, or add `omittedIds`/`totalBefore`), recompute or relabel every dependent count, and either apply one omission policy to all read surfaces or scope `missing` to the canonical observation and say so.

## What works

- `fieldCount`, `workOrderCount` and `workOrderIds` are correctly recomputed from the filtered view.
- Omission is deterministic per key and never mutates state.
- Dropping `fields`, `herds`, `workOrders` and `notices` at least exercises the intended record kinds on the canonical surface.

# Stage 4 - Slice selection

## Contract

The observed slice is bounded at eight and should rotate with active domains
rather than staying a fixed leading slice.

## What works (source-verified)

`src/farmbench/engine/observe.ts#selectObservedOpportunities` (lines 647-667):

- splits items into persona-critical (`PERSONA_CRITICAL_OPPORTUNITY_IDS`,
  lines 105-118, 12 ids) and the rest;
- reserves `PERSONA_CRITICAL_OPPORTUNITY_SLOTS = 1` (line 121) for the
  critical group, clamped to `MAX_OBSERVED_OPPORTUNITIES = 8` (line 102);
- returns `[...critical.slice(0, reserved), ...rest.slice(0, 8 - reserved)]`.

Because the input is already relevance-sorted, a newly high-relevance lever can
displace a lower one, so the slice is not a fixed leading slice of the catalog.

## What is broken or missing

- **O-02 (Low):** the result is not "descending relevance" as documented: the
  reserved critical lever is hoisted to the front even when its relevance is
  lower than the first `rest` item (`observe.ts:663-666` vs `tools.md:31`).
- **O-01 (Medium):** there is no guarantee in source or test that rotation
  happens. `MAX_OBSERVED_OPPORTUNITIES` is 8 and the top levers can be
  permanently high-scoring (`crop` is a constant 30, `herd`/`health`,
  `safety_training` 24 for any herd/worker, ...), so a new domain's lever can be
  locked out. No test references `selectObservedOpportunities` or
  `MAX_OBSERVED_OPPORTUNITIES` (content search over `tests/`).
- **O-04 (Low):** `rest` is not filtered by relevance, so 0-relevance but
  available levers fill unused slots - the view can advertise levers for
  domains the farm does not have when few levers are relevant.

## Evidence

| Claim | Source |
| --- | --- |
| Selection code | `observe.ts:647-667` |
| Cap 8 / 1 reserved | `observe.ts:102,121` |
| Critical id set | `observe.ts:105-118` |
| Documented ordering | `tools.md:31` |
| No rotation test | content search over `tests/` |

Actual rotation across a pivot season: **not re-probed**.

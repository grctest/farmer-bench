# Findings and fixes - stale-observation farmer

Evidence class for every finding: **source-verified** (file/symbol plus live
caller chain). No dispatcher probe was run in this batch, so no finding claims
an observed runtime result.

---

## SO-01 - Medium - Imagery orders are capped at 12 with no eviction

- Location: `src/farmbench/engine/imagery.ts` - `MAX_IMAGERY_ORDERS` (`:52`),
  cap check (`:153-156`), append-only write (`:236-239`).
- Live caller chain: `order_imagery` tool
  (`src/farmbench/tools/registry/imagery.ts:26-52`) -> `orderImagery`;
  `get_imagery_status` (`registry/imagery.ts:75-103`); ecosystem-market imagery
  evidence guard (`src/farmbench/engine/ecosystem-markets.ts:345-355`).
- Why: the only writer appends (`orders: [...orders, order]`) and nothing
  filters or evicts; `assertImageryState` enforces the same 12-record bound
  (`src/farmbench/engine/state/invariants-extra.ts:1845-1893`). A 365-day season
  can easily place more than 12 orders (7-day drone revisit), after which
  `order_imagery` returns `RECORD_CAP_EXCEEDED` forever - even though every old
  order is stale and useless. The ecosystem-market evidence lookup then also
  finds nothing fresh.
- Exact fix: before the cap check, drop expired orders (keep the freshest
  `MAX_IMAGERY_ORDERS - 1`) and then append. Because the id is
  `IMG-<field>-<year>-<day>-<orders.length + 1>` (`:200`), eviction can reuse an
  id; switch to a monotonic sequence or `max(existing suffix) + 1`.
- Regressions: positive - the 13th order succeeds after pruning an expired one;
  negative - 12 unexpired orders still return `RECORD_CAP_EXCEEDED`.

## SO-02 - Low - Stale/expiring severity is inverted and the stale count conflates both

- Location: `src/farmbench/engine/imagery.ts#imageryAlerts` (`:364-379`,
  severity `:376`); `src/farmbench/tools/registry/imagery.ts:97`.
- Live caller chain: `imageryAlerts` -> `buildObservation`
  (`src/farmbench/engine/observe-views.ts:4404`); `get_imagery_status`.
- Why: `days < 0` (expired, unusable for a prescription) is `low`, while
  `0..2` (still fresh, inclusive boundary) is `medium`. The filter
  `days < 0 || days <= 2` is just `days <= 2` (the first clause is redundant).
  `stale: imageryAlerts(state).length` counts the expiring-but-fresh orders as
  stale. Since the prompt alert cap sorts by severity
  (`src/farmbench/providers/prompt.ts:217`,
  `src/farmbench/engine/observe-alerts.ts:4073-4075`), the truly stale alert is
  truncated first.
- Exact fix: `severity: days < 0 ? 'high' : 'medium'`; split the status into
  `expired` and `expiringSoon` counts (or rename `stale`).
- Regressions: positive - an expired order outranks an expiring one; negative -
  timing (2, 1, 0, negative) is unchanged.

## SO-03 - Low - Legacy orders without `validUntilYearIndex` expire across a year boundary early

- Location: `src/farmbench/engine/imagery.ts#imageryExpiry` (`:86-92`);
  `src/farmbench/engine/state/invariants-extra.ts:1861-1873`.
- Live caller chain: `imageryExpiry` -> `imageryFresh`/`imageryDaysToExpiry` ->
  `imageryAlerts`, `applyImageryPrescription`
  (`imagery.ts:264-283`), `get_imagery_status`.
- Why: `validUntilYearIndex` is optional (`:77-78`); when absent, both the
  reader and the invariant fall back to `orderedYearIndex`. An order placed near
  year end with a 7/14-day band wraps into the next year, so the fallback makes
  it look already expired (and the invariant would reject such a restored
  record, since `validUntilAbsoluteDay < orderedAbsoluteDay`).
- Exact fix: when the year is absent, recompute the expiry from
  `addInfoDays(infoDate(orderedYearIndex, orderedDay), revisitDays)` (the same
  derivation used at order time, `:195-198`), in both places.
- Regressions: positive - a legacy day-360 order stays fresh for its band;
  negative - orders with a stored year are unchanged.

## SO-04 - Low - The prescription is nominally per-zone and has no applied marker

- Location: `src/farmbench/engine/imagery.ts#imageryAdvice` (`:253-261`),
  `applyImageryPrescription` (`:307-345`).
- Live caller chain: `apply_imagery_prescription`
  (`src/farmbench/tools/registry/imagery.ts:57-70`) ->
  `setVariableIrrigation` -> `variableIrrigationFactor`
  (`src/farmbench/engine/water-rights.ts:1848`).
- Why: one field-level reading produces one `irrigationFactor`, which is written
  to every zone (`zones.map((zone) => ({ zoneId: zone.id, factor:
  advice.irrigationFactor }))`, `:311-314`). The "per-zone" output is a uniform
  list, not per-zone estimates. There is also no marker on the order or state
  that it was applied, so applying the same order twice charges
  `PRESCRIPTION_COST_CENTS` (45,000) twice.
- Exact fix: record applied order ids (e.g. `imagery.appliedOrderIds`) and make a
  repeat apply idempotent or reject it; if per-zone readings ever exist, derive
  each zone factor from its own value.
- Regressions: positive - a second apply of the same order does not charge
  again; negative - the first apply still writes the same factors.

## SO-05 - Info - Alert message text omits the tool name

- Location: `src/farmbench/engine/imagery.ts:369-378`.
- Why: the message says "Imagery reading for F-001 is stale" while the tool is
  only in the structured `enablingTool` field (`:377`). A tool-consuming agent
  sees it; a text-only consumer does not.
- Exact fix (optional): append " (refresh with order_imagery)" to the message.
- Regressions: positive - text consumers can act; negative - structured output
  is unchanged.

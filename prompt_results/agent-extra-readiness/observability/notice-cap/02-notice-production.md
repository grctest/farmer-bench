# Stage 2 - Notice production

Question: which systems emit notices, and how does `uniqueNoticeId` mark each
event?

**Result: partially works.** Production is broad and durable, but notice
identity is heterogeneous: hardcoded per-event ids, `uniqueNoticeId` suffix
allocation and stable event keys coexist, and notices carry no severity,
deadline or resolution field.

## State shape

- `src/farmbench/engine/state/record-state.ts#NoticeState` is
  `{ id, day, yearIndex, phase, code, message, enablingTool?, neighbourId? }`
  (lines 32-45). There is **no severity, deadline, expiry, resolved/ack flag or
  target kind** - unlike `src/farmbench/engine/observe.ts#AlertObservation`,
  which carries `severity`, `expiresAtTick`, `deadlineDay`, `requires`,
  `enablingTool` and structured `data` (lines 2004-2041).
- `src/farmbench/engine/observe.ts#NoticeObservation` projects the same fields
  plus a resolved `date` and `enablingTool` (lines 2043-2056). The projection
  adds no priority signal.
- Notices live on the core `FarmState` (`src/farmbench/engine/state/types.ts`,
  `notices: readonly NoticeState[]`) and the opening farm starts empty
  (`src/farmbench/engine/scenario.ts#buildStartingState`, `notices: []` line 798).

## Id strategies actually in use

A static sweep of `src/farmbench` finds three strategies:

1. **Hardcoded event-shaped ids** (dominant). Examples:
   `NOTICE-TILE-BLOWOUT-${field.id}-${yearIndex}-${day}`
   (`src/farmbench/engine/agronomy-field-weather.ts`, lines 190-202),
   `NOTICE-BURST-PIPE-${field.id}-${yearIndex}` (same file, lines 277-297),
   `NOTICE-APIARY-WINTER-${yearIndex}` (`src/farmbench/engine/bees.ts`, lines
   1646-1652), `NOTICE-MARKET-REPORT-${report}-${year}` and
   `NOTICE-SPRAY-DRIFT-${order}-${neighbour}` (`lat.md/events-markets.md`,
   `lat.md/compliance-trade.md`). Most guard with a manual
   `state.notices.some((n) => n.id === id)` check.
2. **`uniqueNoticeId(base, taken)`** (`src/farmbench/core/ids.ts`, lines
   329-340, delegating to `#uniqueId` at 270-280). It returns `base` when free
   and otherwise the first free `base-2`, `base-3`, ... against the list the
   caller passes. Used at ~180 call sites, including recurring bases such as
   `NOTICE-COOP-CALL-PAID` (`src/farmbench/tools/registry/finance.ts`, line
   2685) and `NOTICE-CERT-PREMIUM-WITHHELD`
   (`src/farmbench/engine/certifications.ts`, line 1195). It is also used as a
   generic allocator for non-notice records (`SEC-` controls in
   `farm-security.ts`, `CART-` assignments in `harvest-logistics.ts`, forage lot
   ids in `forage.ts`), so the name overstates its notice-specific contract.
3. **`stableNoticeId(eventKey)`** (`src/farmbench/core/ids.ts`, lines
   315-327) - the documented stable re-emission convention. Its only caller is
   `src/farmbench/engine/state/invariants-notice-dedup.ts#assertNoticeStableIdReemission`
   (line 59), which itself runs only under `FARMBENCH_VALIDATE_SUMMARY=1`
   (`src/farmbench/engine/tick.ts`, lines 18-19 and 110-115). No engine
   subsystem uses it to mint a notice.

## Synthetic notices

`src/farmbench/engine/observe-views.ts#buildObservationTail` adds one
`MACHINE_COLD_EXPOSURE_COMPARATOR` notice per eligible machine from
`src/farmbench/engine/machinery.ts#machineColdExposureComparator` (lines
1660-1698). The comparator fires below `FROZEN_WORK_TEMPERATURE_C` when a
machine has a fuel tank or is winter-exposure eligible, and its own record says
`basis: 'advisory-observation'`, `settlementInput: false`. Its id is
`machine:cold-exposure-comparator:<year>:<day>:<machineId>`. These notices are
not persisted; they are rebuilt on every observation.

## Retention and resolution

No production code removes a notice from `state.notices`:

- a static grep for notice pruning finds only the prompt-side slice, the
  observability filter and a local `consumed.notices.filter` in
  `src/farmbench/tools/registry/community.ts`;
- `state.notices` is append-only (`[...state.notices, notice]`) or patched in
  place by id (`value-added-processing.ts`, `dairy-operations.ts`);
- the invariant hub requires notice ids to be unique and reads notices as
  evidence (`src/farmbench/engine/state/invariants.ts`, lines 316-321 and
  1394-1397).

That is deliberate for auditability, but it means there is no acknowledgement,
resolution or expiry path: a `MACHINE_BREAKDOWN` notice stays "actionable"
forever after the repair.

## What works

- Notices are persisted state, survive replay and are covered by the unique-id
  invariant.
- The 365-day loop has a real notice stream: every tick can append, and nothing
  prunes it.

## What is broken or missing for an AI agent

- **No severity/deadline/resolution (Medium).** The cap and the prompt cannot
  rank a notice; see [03-cap-mechanics.md](03-cap-mechanics.md) and
  [06-enabling-tool-loss.md](06-enabling-tool-loss.md).
- **Stable re-emission is not enforced in production (Medium).** See
  [07-dedup.md](07-dedup.md).
- **Unbounded append-only feed (Low).** Opening is empty and nothing prunes, so
  even one notice per day passes 100 by day 100 and 25 by day 25; the caps are
  guaranteed to bind every season. Old resolved notices keep consuming slots.

## Fix

- Add a derived `severity`/`domain`/`deadlineDay` to `NoticeObservation` from
  the notice `code` (one table in `observe-alerts.ts`, shared with
  `NOTICE_TOOL_BY_CODE`), or persist them on `NoticeState`.
- Add a bounded retention policy (for example, keep the newest N per code plus
  every unresolved one) in the Night pass, guarded by the existing invariants,
  so the audit trail stays useful without unbounded growth.
- Mint notices through `stableNoticeId(eventKey)` and make
  `assertNoticeStableIdReemission` part of the summary tier for real notice
  ids, not a synthetic `SUMMARY-*` key.
- Rename or split `uniqueNoticeId` so non-notice record allocators do not read
  as notice identity.

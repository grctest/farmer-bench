# Stage 1 - Orientation

Verdict: **partial**. The enabling tool and retained-read state are visible
before any request; the advice source catalog itself is only visible after a
free `get_advice` call.

## What the stage promises

Before acting, the agent should see the published advice sources and the
enabling `get_advice` tool in the observation, so it can decide to buy a read.

## What the code does

- `src/farmbench/engine/observe.ts#buildObservation` builds the compact `info`
  slice at lines 3430-3525. It publishes, when the info seam exists:
  - `enablingTool: 'get_advice'` (line 3523),
  - active subscription ids, covered source ids, available subscription catalog
    with `enablingTool: 'subscribe'` (3441-3470),
  - `adviceReads` projected as advisory material: id, sourceId, topic,
    observedAt, ageDays, expiresAt, published terms (cost, ownerHours, lagDays,
    accuracy, bias), a confidence label, and resolved forecast outcome
    (3471-3508),
  - `pendingAdvice` with id, sourceId, signalRef, dueAt, published cost and
    ownerHours (3509-3522).
- Every one of those entries carries `ADVISORY_PROJECTION_BASIS`
  (`settlementInput: false`), so the agent is told this is reading material.
- The source catalog (`PUBLISHED_ADVICE_SOURCES`) is not in the observation; it
  is returned by the free no-source branch of `get_advice`
  (`src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries`, lines
  388-434).

## What works

- The agent is never left without a pointer: `enablingTool: 'get_advice'`
  appears in the info slice and again in the no-source response (line 431).
- The projection publishes no hidden truth: neither `value`/`errorBand` of
  retained reads nor `noise`/`groundedValue` of pending requests are exposed
  (see stage 4).
- Expiring subscriptions surface `expiredSubscriptionIds` +
  `inactiveOfferId` + `enablingTool: 'subscribe'` (407-430), so renewal is
  discoverable.

## What is missing / notes

- The source catalog and prices are only discoverable by spending a call on
  `get_advice {}`. That is cheap (free) but the observation alone does not list
  the eight sources; an agent that never calls the tool has no source menu.
  This is a discoverability note, not a truth leak.
- Runtime: **not re-probed** (source-only audit).

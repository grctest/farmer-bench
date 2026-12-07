# Stage 4: Record-completion guard

Whether the `credits settled` marker truly blocks a second payment when both paths touch one verified record.

## Evidence matrix

| Property | Result | Evidence |
|---|---|---|
| Exposed | engine-internal | guard is a record field |
| Reachable | Yes on every settlement branch | `financial-lifecycle.ts:249`; `advanced-systems.ts:1807`; `ecosystem-markets.ts:684` |
| Executed | source-verified (no probe) | |
| Effective | Yes, with caveats | see below |
| Observable | Partial | only via the record's `note` |
| Settled/durable | Yes | note is part of the persisted record |
| Repeatable | Yes | |

## Trace

- Canonical predicate: `ecosystemCreditsSettled(record)` = typed fields present **or** note equals `credits settled` (`ecosystem-markets.ts:359-365`). It is private.
- Explicit tool: checks only the note (`advanced-systems.ts:1807`), writes only the note (`1845`).
- Night Path A: checks only the note (`financial-lifecycle.ts:249`), writes only the note (`292`).
- Night Path B: checks the predicate (`ecosystem-markets.ts:684`), writes note + typed fields (`724-727`).

## What works

The marker is written before the record is returned, and every paying branch checks a marker before posting. Explicit→Night and Night→explicit orderings are both blocked: Night→explicit is additionally blocked because Night sets `status: 'expired'` and the tool requires `verified`.

## What is broken or missing

Three guards of two different strengths. The note-only guards would miss a record that carries typed settlement fields but no note (F-05-2). The guard is also not year-scoped: once settled, a record can never settle again even if re-verified in a later year.

## Fix

Export `ecosystemCreditsSettled`, use it in all three places, and include the settled year so a multi-year record can settle per year while remaining idempotent within a year.

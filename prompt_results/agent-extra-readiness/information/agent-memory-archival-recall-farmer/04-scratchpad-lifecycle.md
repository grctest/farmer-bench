# Stage 4 — Scratchpad lifecycle

Does the scratchpad clear only at the correct day boundary and get snapshotted when
stamped, and does `update_memory` alone not count as reflection?

## Clearing and snapshotting: yes at day close

`clearScratchpad(memory, archivedAt?)` returns memory untouched when the scratchpad is
empty; otherwise blanks it and, when `archivedAt` is supplied, appends a
`notes/scratchpad` `deleted` archive entry, capped and counted (`engine/memory.ts:646-675`).

`runner/phase-advance.ts#clearRunScratchpad` supplies the clock stamp (`42-62`). It is
called:

- when the day changed and the phase closed without reflection
  (`phase-advance.ts:117-132`): an `end_day` trigger, or a night close with
  `reflectionRequested` and `reflectionEligible` both false;
- when a reflection resolution is persisted (`phase-advance.ts:179-186`).

So the scratchpad is not cleared mid-day; `retainChars` can keep a tail while the full old
text is archived (`phase-advance.ts:52-60`).

## Reflection exclusion: yes

`recordReflectionActivity` marks a session reflected on agent mutations, changed
events/work orders/term loans/contracts/obligations, new notice ids or non-routine ledger
postings (`runner/reflection.ts:123-178`). `update_memory` is routed to
`recordMemoryWriteActivity` instead (`runner/dispatcher.ts:1518-1520`), which sets
`reflectionEligible` only if `memoryWriteCountsAsReflection === true`
(`reflection.ts:180-184`) - and the tracker defaults that to false
(`reflection.ts:19-31`). Writing a note alone does not trigger reflection, as documented.

## Defect: mid-day overwrite is not snapshotted

`update_memory({scratchpad: "new"})` overwrites the old scratchpad in
`applyMemoryPatch` without archiving it (`engine/memory.ts:635`). The day-close snapshot
only preserves the *final* scratchpad of the day, so all earlier same-day contents are
lost. That is the "memory loss is silent" case for the one field the docs say is routinely
cleared. See M1.

**Fix:** in `applyMemoryPatch`, when `patch.scratchpad` is supplied and differs from the
current value, archive the previous text (`section: notes`, `entryId: scratchpad`,
`reason: overwritten`, same `archivedAt`) before assigning. Add a test that two scratchpad
writes in one day yield two archive entries.

**Runtime not re-probed.**

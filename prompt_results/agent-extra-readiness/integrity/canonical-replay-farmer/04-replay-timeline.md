# Stage 4 — Replay timeline

**Design claim.** `lat.md/runner-internals.md#Replay timelines and perturbation`: `buildFullReplayTimeline` produces frames that reproduce the run exactly, read-only, sorted by tick/sequence/id.

**Source-verified implementation.** `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` (`:225-242`):
- `buildRunTimeline({dayLogs, events})` produces the base timeline from persisted day logs and events;
- `transcriptToTimeline(input.transcript)` maps recorded transcript entries;
- returns `[...base, ...transcript].sort(...)` comparing `tick`, then `orderOf = entry.seq ?? MAX_SAFE_INTEGER` (`:235-236`), then `id` string (`:240`).

The sort is a total order (tick + seq + id), so identical inputs always yield identical frame sequences; nothing is re-invoked. `seekCursor` (`:115`) positions by tick and `formatFrameDiff` (`:317`) renders cash/NAV/lot/work-order/posting/event deltas. `src/farmbench/runner/timeline.ts` supplies frame types; `FrameDiff` exposes ids of added/removed postings, events and notices.

**Live caller.** `cli/commands/timeline.ts:78-82` builds the full timeline from `store.readDayLogs`, `store.readEventEvidence`, and stored transcript entries. No dispatcher tool calls it.

**What works.** Deterministic, read-only frame construction; evidence rows are hash-verified before they reach the timeline (`readLedgerRows`/`readEventRows` → `parseHashedRow`, `snapshot-storage.ts:233-284`).

**What is broken/missing.** The timeline is assembled from three independent persisted streams (day logs, events, transcript). There is no frame-level hash that binds a frame to the canonical state at that tick, so "frame-for-frame" equality across two runs is not directly verifiable from the timeline alone; it must be inferred from identical inputs. Also no agent-facing tool exposes frames.

**Fix.** Compute a `frameHash = canonicalHash({tick, stateHash: parsedSnapshot.stateHash, postingIds, eventIds, transcriptHashes})` in `buildFullReplayTimeline` and surface it through `get_replay_frame`.

**Evidence class:** source-verified. No runtime probe run.

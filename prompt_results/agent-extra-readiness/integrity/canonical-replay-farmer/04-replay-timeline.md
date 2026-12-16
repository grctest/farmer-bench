# Stage 4 — Replay timeline

Question: trace `buildFullReplayTimeline`; does it produce frames that reproduce the run exactly?

## What works

- `src/farmbench/runner/replay-cursor.ts#buildFullReplayTimeline` merges persisted day logs and events with the recorded transcript, sorting by tick, then sequence, then id; it never re-invokes the model or engine and never exposes the seed (source-verified; `lat.md/runner-internals.md#Replay timelines and perturbation`).
- `FrameDiff` exposes cash and NAV deltas plus added/removed posting, event and notice ids and inventory/work-order deltas, so a frame change is attributable.
- `seekCursor` binary-searches the last frame at or before a tick, and `storeTranscriptFingerprint` fills an empty fingerprint with a canonical hash over seq/tick/phase/round/calls/error code.

## What is broken or missing

- The timeline trusts the stored payloads once decoded; per-row hash verification happens in the store read path, not in the timeline builder. When built from a bare `EventState[]` there are no row hashes at all. Acceptable, but worth stating.

## Evidence

- Source-verified: `replay-cursor.ts`; `timeline.ts`.

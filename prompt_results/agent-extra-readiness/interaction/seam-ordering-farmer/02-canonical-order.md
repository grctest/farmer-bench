# Stage 2 — Canonical order

**Status: MECHANIC WORKS / LENS FAILS.** The list the live tick iterates is real, but it
places `scheduler` before `agronomy`. *Evidence: source-verified + runtime-probed.*

`src/farmbench/engine/tick.ts#CANONICAL_SYSTEM_ORDER` (lines 26-43) fixes 16 slots with
`scheduler` at index 3 (line 30) and `agronomy` at index 4 (line 31).
`src/farmbench/engine/systems.ts#standardSystemNames` (150-151) mirrors it.
Runtime probe of `standardSystemNames({...catalog})` returned
`[climate, events, scheduler, agronomy, livestock, ...]` — scheduler precedes producer.
The session system set matches. *source-verified + runtime-probed.*

`lat.md/simulation.md#Tick ordering` documents the order but does not state that
agronomy follows scheduler. A reader can wrongly assume producer-before-consumer.
(committed-artifact) Fix: name the real relative order in that section (doc-only).

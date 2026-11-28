# Stage 8 — Evidence and settlement

Does a fixed-seed 365-day year keep caps, holds and ages intact?

**What works (`source-verified`).** TTL (21), bump cap (7), hold (5) and lifecycle aging all use absolute run-day keys when live callers supply `clock.yearIndex`; the prompt's "TTL resets at the boundary" and "`autoResumeDecision` orphaned" suspicions are both false in current source. `OVERDUE_BUMP_CAP` is a persisted counter, not a recomputed value.

**What is broken/missing (`source-verified`).** (a) Carryover values are invisible to the agent (F1); (b) optional year-index fallbacks are latent traps (F2); (c) null year indices skip aging on legacy state (F3); (d) hold boundary and manual-resume policy undocumented in-view (F4). Evidence labels: `source-verified` for F1–F4; **no `runtime-probed` claim** — `bun` unavailable here (Node 26 only).

**Fix.** F1–F4 in `findings-and-fixes.md`; re-run the bounded-sleep fixed-seed probe with `bun` available.

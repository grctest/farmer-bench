# Stage 4 — Curing and baling (v4)

## Intended behavior

`prompts/23-forage-hay-enterprise-farmer.md` §3.4 asks for `advanceForageNight` on the `forage` stream, rain/spoilage on `forage.spoilage`, and `baleForage` minting a provenance lot plus an ordinary `hay` inventory lot.

## Current state

**Works (source-verified, runtime not re-probed).** `advanceForageNight` resolves on owner-only and hired nights (`src/farmbench/engine/labor-system.ts#runNightDomainPasses`, S2); spoilage consumes `quantityKg` and the linked inventory lot (`src/farmbench/engine/forage.ts:320-355`, S5). A successful `baleForage` mints both a provenance forage lot and a `hay` inventory lot (`forage.ts:407-490` region, S3).

**Broken/missing.** F1 (High): when the windrow is not ready or salvageable, `baleForage` returns `PREREQUISITE` (`forage.ts:407-412`) but `applyForageWorkOrderCompletion` simply returns the unchanged state (`:552-560`). The scheduler still marks the work order `complete`: no lot, no notice, no retry signal. An agent that bales too early loses the crop with no explanation.

## Fix

Emit a `FORAGE_BALE_BLOCKED` notice on failure, keep the order non-terminal or return `needs_reschedule`, and publish `salvageEligible`. Exact fix in `findings-and-fixes.md`.

## Verdict

Curing and successful baling work; failed baling is silently terminal — the stage's main open defect.

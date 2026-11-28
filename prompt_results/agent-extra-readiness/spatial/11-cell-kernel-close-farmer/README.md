# README — cell-kernel-close farmer

Scope: one narrow systems lens — **does the live `closeDayCell` kernel close `q_day` with product-of-quality sensitivities and a zero-GDD thermal fallback, not the diagnostic helper?** Re-run against current `src/` and `lat.md/` on 2026-11-28 (Bun 1.4.5). Verdict: **PASS on the kernel; PARTIAL on observability.**

`closeNightChunks` (called by `applyGridTickToState` at Night) writes `qDay` for each dirty cropped cell via `closeDayCell`, zeroes every accumulator and tick weight, and clears dirty bits. `DEFAULT_SENSITIVITIES` sums to 1 and the probe confirmed the product contract plus the unweighted thermal fallback on a zero-GDD day. The suspected "settlement reads a diagnostic" seam is **absent**: `qDayForCell` has no production caller.

## Evidence legend

- `[SOURCE]` — direct read of current `src/` or non-test `lat.md/`.
- `[RUNTIME]` — fixed-seed `--seed 1` probe (`/tmp/opencode/probe-b21/probeA.ts`, `bun test`, `bun run farmbench smoke`).
- `[ARTIFACT]` — checked-in test.

## Stage documents

1. [Orientation](01-orientation.md) — grid geometry/channels before `end_phase`.
2. [Tick accumulation](02-tick-accumulation.md) — six channels and thermal arrays.
3. [Night close](03-night-close.md) — live caller chain and `qDay` writes.
4. [Sensitivity product](04-sensitivity-product.md) — product, not arithmetic blend.
5. [Zero-GDD fallback](05-zero-gdd-fallback.md) — frozen-March behavior.
6. [Clean-up](06-cleanup.md) — accumulator zeroing and dirty-bit clearing.
7. [Live versus diagnostic](07-live-versus-diagnostic.md) — `qDayForCell` is unused by settlement.
8. [Evidence and settlement](08-evidence-and-settlement.md) — tool visibility and NAV reach.

## Findings index

See [findings-and-fixes.md](findings-and-fixes.md): 2 Medium, 3 Low.

## Pass items for the lens

- Live kernel `closeDayCell` is wired from `agronomy.ts` → `applyGridTickToState:859-877` → `closeNightChunks:677-800` → `kernels.ts#closeDayCell:271-303`. `[SOURCE][RUNTIME]`
- Suspected diagnostic-read seam absent: `qDayForCell` is called only by tests. `[SOURCE]`
- `bun test tests/unit/engine/grid-tick-wiring.test.ts` → 17 pass / 0 fail. `[RUNTIME][ARTIFACT]`

## Probe command

```
/workspace/.bun/bin/bun /tmp/opencode/probe-b21/probeA.ts
```

No source, test, config, doc, prompt, golden artifact, or folder outside this output folder was modified.

# Stage 5 — Enabling tool

**Question:** does each alert name a callable tool that refreshes or replaces the stale item?

## What works (source-verified)

All enabling tools named by the staleness alerts are registered, provider-visible and callable:

- `order_imagery` — `src/farmbench/tools/registry/imagery.ts#imageryToolEntries` order 155, domain `field_work`, phase `M/A/E`. Calls `orderImagery` (new reading with a new id, fresh expiry from `addInfoDays`), charges 90k/120k/180k¢, posts a ledger entry. This is the refresh/replace tool named by every `imageryAlerts` row and by `get_imagery_status`.
- `apply_imagery_prescription` — same file, order 156; writes per-zone VRI factors after passing `imageryFresh`.
- `get_imagery_status` — order 157, phase `*`, `readOnly: true`.
- `get_advice` — `src/farmbench/tools/registry/info-advice.ts#infoAdviceToolEntries` order 54, domain `observe`, phase `*`, `readOnly: false` (paid). This is the refresh tool named by `adviceAlerts`.

`src/farmbench/engine/enabling-tool-aliases.ts#resolveEnablingTool` maps only historical ids (`get_apiary_status`, `hold_flowers`); `order_imagery`/`get_advice` pass through unchanged. `src/farmbench/engine/observe-alerts.ts#finalizeAlert` validates each alert's `enablingTool` with `validateRegisteredToolReference` against the name set installed by `installRegisteredToolNames` at session boot (`enabling-tool-integrity.ts`), so a phantom id would be stripped. A dedicated coverage check exists at `tools/registry.ts#enablingToolCoverageReport`.

**Conclusion:** the prompt's suspected "alerts name no enabling tool" seam is **not present**. Both alert families name a live refresh tool, and the registry/validation path confirms resolvability.

## What is broken / missing

- No missing tool. Residual adjacent defect: **F3 (low)** — the imagery status row still shows advice from the expired order it is telling the agent to replace; see [findings-and-fixes.md](findings-and-fixes.md#F3).

## How to fix

No wiring change needed for enabling tools. Optionally add `order_imagery`/`get_advice` to a pinned coverage assertion so a future rename is caught at boot (the generic `finalizeAlert` already strips unknown ids).

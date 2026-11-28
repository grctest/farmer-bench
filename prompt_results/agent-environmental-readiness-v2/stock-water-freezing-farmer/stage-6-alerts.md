# Stage 6 — Alerts: do warnings precede thirst losses?

Purpose: verify `waterOpsAlerts`/`thermalReserveForHerd` warn before damage. **Verdict: partial — frost arms and failed checks alert, but unchecked herds are silent and tool payloads are thin.**

## Design intent

`lat.md/tool-domains.md#Result codes`:33 and `#Schema fallbacks`:47; `lat.md/nutrient-herd-detail.md#Reserves and mortality`:57.

## Source verification

- `waterOpsAlerts` (`water-operations.ts:630-666`) emits `waterops:frost:<id>` for due unresolved frost arms and `waterops:trough:<id>` for the last three failed checks `[source-verified]`.
- No forecast-driven freeze alert exists for a herd never checked (H2) `[source-verified]`.
- `tools/registry/water-operations.ts:240` returns only alert ids (L6) `[source-verified]`.
- `thermalReserveForHerd` is private at `livestock-tick.ts:182`, reachable only via `advanceHerdForTick` (M5) `[source-verified]`.

## What works

Due frost-protection arms and confirmed frozen troughs produce agent-visible notices before or during losses.

## What is broken or missing for an AI agent

- **H2:** a herd never checked gets no warning even on a hard-freeze day `[source-verified]`.
- **L6/M5:** the tool drops alert detail, and the prompt-cited thermal helper is not an exportable audit surface `[source-verified]`.

## How to fix

Add a forecast alert pass, return full alert objects, and export/document the helper. See `findings-and-fixes.md` H2, L6, M5.

## Evidence

All statements `[source-verified]` from current source. No `[runtime-probed]` evidence.

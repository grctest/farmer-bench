# Stage 6 — Alerts

Purpose: check warnings precede losses. **Verdict: partial**

## Design intent

`lat.md/weather.md#Forecasts`:13; `lat.md/tool-domains.md#Registry groups`:9.

## Source verification

- `water-operations.ts:630-666` `waterOpsAlerts` emits due frost-arm and recent failed-trough alerts `[source-verified]`.
- `tools/registry/water-operations.ts:240` returns alert IDs only `[source-verified]`.

## What works

Some alerts are published and folded into observation (`observe-views.ts:2685`).

## What is broken or missing for an AI agent

Unchecked herds get no forecast freeze warning; tool status drops message/severity.

## How to fix

See H2 and L6.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Stage is partial: `waterOpsAlerts` (`water-operations.ts:721-749`) emits due frost-arm and recent failed-trough alerts, but no forecast pass covers unchecked herds (F2), and the status action returns alert ids only (F6).

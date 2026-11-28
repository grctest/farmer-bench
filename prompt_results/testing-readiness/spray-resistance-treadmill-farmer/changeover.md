# Changeover

Checks that an uncleaned sprayer changeover blocks a spray order unless an override is accepted.

## Documented intent
- `lat.md/compliance-trade.md#Sprayer hygiene`: incompatible product changeover requires cleanout; `changeoverReason` returns `UNCLEANED_CHANGEOVER`.

## Current source
- `changeoverReason` returns `'UNCLEANED_CHANGEOVER'` for a registered machine carrying a different product class; it returns `undefined` when no registered sprayer record matches. `[source-verified]` (`engine/sprayer-hygiene.ts:226–238`).
- The spray work-order path calls it with a machine id read from tool args (`machineId`/`machine_id`/`implementId`), and unregistered machines skip the check. `[source-verified]` (`tools/registry-work-orders.ts:1468–1485`).
- Residue is persisted via `effectData.sprayerMachineId` → `recordSprayResidue` in the completion handler. `[source-verified]` (`engine/crop-operations.ts:996–1002`).

## Gap
- **SR-1 (still open, Medium):** omitting the sprayer id (or naming an unregistered sprayer) bypasses the hygiene gate; `uncleanOverride` is the only contamination-recording branch. `[source-verified]`.

## Verdict
Gate exists: **pass**. Gate robustness: **gap**.

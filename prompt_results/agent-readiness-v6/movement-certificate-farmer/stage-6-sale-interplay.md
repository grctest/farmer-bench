# Stage 6 — Sale interplay (movement-certificate farmer)

**Stage verdict: Fully functional.** Certificate, standstill, quarantine, withdrawal and deadstock gates have all-outlet parity with enabling recovery tools.

## Evidence matrix

| Claim | Source symbol / file | Evidence class | Status |
|---|---|---|---|
| All-outlet sale-gate parity | `livestockSaleGate` every outlet caller; `LIVESTOCK_SALE_GATE_CODES` | source-verified | pass |
| Certificate prerequisite | `certificateForHerd:408` | source-verified | pass |
| Withdrawal/quarantine/deadstock codes | `livestock-sale-gate.ts:52-54`, `withdrawalTicksRemaining:66` | source-verified | pass |

## Complete trace

- **Public tools:** `cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell`, `sell_product`.
- **Registration / availability:** `livestockToolEntries:81`, `marketsToolEntries:223`; `availableToolsForState:715`.
- **Handler → engine:** gate check per outlet; forwarded codes; rejection non-destructive.
- **Scheduler / Night caller:** clocks tick Nightly.
- **Persisted state / invariants:** unchanged on rejection; `assertStateInvariants:115`.
- **Observation / alert:** specific code + enabling tool (e.g. movement permit, wait standstill).
- **Ledger / NAV:** no posting on rejection.
- **Repeatability:** retry after recovery.

No open finding at this stage.

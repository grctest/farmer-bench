# Stage 6 — Sale interplay (Fully functional)

`cull_livestock`, `process_livestock`, `send_to_processing`, `manage_livestock action=auction|processor_delivery|sell` and `sell_product` enforce certificate, standstill, quarantine, withdrawal and deadstock parity with enabling-tool guidance.

## Gate matrix

| Gate | Status | Evidence class | Exact source |
|---|---|---|---|
| Exposed | Pass | source-verified | all five outlet tools registered |
| Effective | Pass | source-verified | `livestockSaleGate` callers across `markets.ts`, `animal-care.ts`, `registry-livestock*.ts` |
| Recoverable | Pass | source-verified | `livestockSaleEnablingTool` names recovery tool; rejection non-destructive |

## Trace

Every outlet reads the same authoritative gate; forwarded codes and partial-scope handling are consistent. Caller-forged certificate IDs are ignored at both engine and handler. No parity gap found.

## Evidence matrix

| Claim | Class | Source |
|---|---|---|
| All-outlet parity | source-verified | `livestockSaleGate` callers under `tools/` |

No open finding. No runtime probe.

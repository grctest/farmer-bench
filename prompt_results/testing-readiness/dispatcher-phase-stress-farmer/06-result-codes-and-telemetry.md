# 06 — Result codes and telemetry

**Docs:** `lat.md/tool-domains.md#Result codes and schema fallbacks`, `lat.md/runner-internals.md#Telemetry`. **Source:** `tools/registry-types.ts:383` (`toolStatusForCode`), `tools/tool-codes.ts`, `runner/dispatcher.ts:543` (`sessionOperatorTelemetry`), `runner/observability.ts`, `runner/timeline.ts`, `cli/commands/replay.ts`. Evidence `S`,`R`.

## Runtime probe (`R`)

```
toolStatusForCode('OK')='ok' ; ('QUEUED')='queued' ; ('REJECTED')='rejected' ; ('ERROR')='error'
```

## Attempts

| Lever | Observed behaviour | Class |
| --- | --- | --- |
| `ok`/`queued`/`partial`/`rejected`/`error` derivation | consistent via `toolStatusForCode` | guarded |
| Telemetry after each phase | `sessionOperatorTelemetry` + transcript + timeline/replay readers | guarded |
| `openRunStore` citation | definition at `persistence/run-store.ts:264`, not the consumer files — F-2 | drift |

## Verdict

**HELD** for codes/telemetry; citation drift recorded in F-2.

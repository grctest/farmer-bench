# 4. Tool envelopes

## Contract
`ToolEnvelope`, `isSuccessfulEnvelope`, `isFailedEnvelope` discriminate on `ok` and carry `status`, a `ToolResultCode`, `stateHash`, `navCents`, `roundsUsed`/`roundsLeft`, optional `phaseClosed` and budget advisories (`lat.md/public-api.md#Tool envelopes`).

## Evidence
- Code: `src/farmbench/runner/dispatcher.ts#ToolEnvelopeBase` carries `status`, `code` (ToolResultCode), `stateHash`, `navCents`, `roundsUsed`, `roundsLeft`, `phaseClosing`, optional `advisory` (`ROUND_BUDGET_LOW`), optional `phaseClosed`, optional `dedupe`, `availableTools`.
- Code: `ToolEnvelope<TData>` is `ToolEnvelopeBase & ({ok:true; data:TData} | {ok:false; data:TData & ToolFailureData})`.
- Code: `isSuccessfulEnvelope`/`isFailedEnvelope` narrow on `envelope.ok`; `ToolFailureData` carries `reason`, `message`, `tool`, `issues`, `harness`, enabling fields.
- Command run: `bun run smoke --seed 1` succeeded (exit 0) exercising the envelope path.

## What works
- The discriminated union and its narrowing helpers match the documented contract.
- Session idempotency/dedupe field is present.

## Gaps
- None observed on the type contract. (Runtime envelope field presence was not exhaustively probed across every tool.)

## Fix
- None.


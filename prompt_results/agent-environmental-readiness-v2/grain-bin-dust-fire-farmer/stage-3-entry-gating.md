# Stage 3 — Entry gating

Are unsafe entries actually blocked and logged (`binEntryAllowed`, `recordBinEntry`)?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | `bin_entry` (`src/farmbench/tools/registry/operations.ts:601-606`) and `manage_storage` entry action |
| Reachable | Yes | phase `M/A/E` |
| Executed | Yes | `performBinEntry` (`src/farmbench/engine/bin-entry.ts:173-253`) |
| Effective | Yes | `binEntryAllowed` requires oxygen ≥19.5, no crusting, harness, observer (`drying.ts:1437-1451`) |
| Observable | Yes | `ENTRY_DENIED` code, reasons, safety incident (`bin-entry.ts:219-224`) |
| Settled/durable | Yes | `recordBinEntry` appends a bounded record (`bin-entry.ts:306-343`) |
| Repeatable/economical | Yes | up to `MAX_BIN_ENTRIES` = 40 retained |

## Trace

- Caller-independent safety is resolved from state: oxygen from a persisted probe or the safe-air
  default, harness from inventory/PPE, observer from a real employed worker
  (`bin-entry.ts:59-124`). Caller attestations are echoed as `ignoredArgs` and ignored
  (`bin-entry.ts:104-109`).
- Crusting is derived from the lot's wet-holding limit (`bin-entry.ts:204-206`), not the caller.
- Denied entries return `ENTRY_DENIED` and record a safety incident; allowed and denied entries are
  both recorded (`bin-entry.ts:218-234`).

## What works

The gate is enforced, not merely computed: a denial is a real refusal with reasons, an incident and a
persisted record. Caller-supplied oxygen/harness/observer/crusted values cannot open a bin.

## What is broken or missing

None found. (The prompt's "caller-supplied crustedGrain can suppress a denial" caveat does not match
current code: `resolveBinEntrySafety` hard-codes `crustedGrain: false` and `performBinEntry` re-derives
it from lot state at `bin-entry.ts:204-206`.)

## Source symbols

`src/farmbench/engine/drying.ts#binEntryAllowed`,
`src/farmbench/engine/bin-entry.ts#performBinEntry`,
`src/farmbench/engine/bin-entry.ts#resolveBinEntrySafety`. Evidence class: source-verified.

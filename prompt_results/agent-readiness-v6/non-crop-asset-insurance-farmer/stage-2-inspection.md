# Stage 2 - Inspection

Verdict: **Partially functional** - the inspection math exists but is not agent-operable.

Goal: `underwriterInspection` gates coverage on a real inspection with a specific enabling tool.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Engine | `underwriterInspection` (`src/farmbench/engine/non-crop-insurance.ts:272`) derives inspection status from upkeep debt and missing records | source-verified |
| Inspection writer | `inspectNonCropPolicy` (`:303`) calls it at `:323`; `nonCropInspectionKey` (`:296`) is its persisted key | source-verified |
| Tool caller | **none** - `inspectNonCropPolicy` appears only in its own module; no `insuranceToolEntries` entry, no Night import | source-verified (repo-wide grep) |
| Coverage effect | the status readout may report the inspection requirement, but nothing lets the agent complete an inspection | source-verified |
| Public export | `underwriterInspection` is also re-exported through `src/farmbench/public/engine-production.ts:33` - reachability without a game action | source-verified |

## Gate results

- Exposed: **fail** - no provider-visible inspection tool.
- Reachable: **fail** - no action can produce an inspection record.
- Executed: **fail** - `inspectNonCropPolicy` has no caller.
- Effective: pass only in the abstract - the gate math is pure and bounded.
- Observable/recoverable: **fail** - no enabling tool can be named.
- Settled/durable: pass if a record existed (key format), but none can be written.
- Repeatable: n/a.

Finding: INS-02 (Medium).

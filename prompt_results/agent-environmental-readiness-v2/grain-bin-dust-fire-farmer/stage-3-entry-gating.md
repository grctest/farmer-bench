# Stage 3 — Entry gating

**Verdict: Works.** Unsafe bin entries are refused, logged and cannot be forged by caller arguments.

**Design intent.** `lat.md/environmental-systems.md#Worker safety` expects confined-space prerequisites to be enforced, not just computed.

**Source-verified trace (S).**
- `drying.ts#binEntryAllowed` (`:1000-1014`) requires oxygen ≥ 19.5%, no crusting/bridging, a harness and a standby observer; returns `{allowed:false, reasons:[...]}` with specific reason strings.
- `bin-entry.ts#resolveBinEntrySafety` (`:56-111`) derives oxygen from a persisted probe (`BIN_ENTRY_SAFE_OXYGEN_PCT = 21`, `:32`) or the safe-air default; harness from persisted inventory/PPE; observer from employed, uninjured workers. Caller-supplied `oxygenPct`, `harnessUsed`, `standbyObserver` are ignored and echoed in `ignoredArgs` (`:94-96`).
- `bin-entry.ts#performBinEntry` (`:160-217`) calls the gate, computes risk, and always calls `recordBinEntry` — denied entries are still recorded with `allowed:false`, so the audit trail survives. `tools/registry/operations.ts:602-646` returns `ENTRY_DENIED` for a blocked entry.

**Runtime probe (R).** `binEntryAllowed(18,true,false,false)` → `{allowed:false, reasons:['oxygen below 19.5%','crusted or bridged grain must be broken externally','safety harness required','standby observer required']}`.

**What works / gaps.** Hard enforcement with forged-argument rejection (a real improvement over advisory-only). Gap: `crustedGrain` is the one input still taken from the caller (`:91`), documented as "an on-site physical observation" — a label-only claim the agent can set false.

**Fix.** Derive crusting from persisted grain state (e.g., wet-holding hours / storage-days marker) or require an explicit work-order confirmation before allowing an entry (Low: `bin-entry.ts#resolveBinEntrySafety`).

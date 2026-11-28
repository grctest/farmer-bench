# Stage 3 — Entry gating

**Verdict: works.** Unsafe bin entries are refused, logged and cannot be forged by caller arguments. **[source-verified]**

**Design intent.** `lat.md/environmental-systems.md#Worker safety` expects confined-space prerequisites to be enforced, not merely computed.

**Current source trace.**
- `drying.ts#binEntryAllowed` (1000+) requires oxygen ≥ 19.5%, no crusting, a harness and a standby observer; returns reason strings on refusal.
- `bin-entry.ts#resolveBinEntrySafety` (56-111) derives oxygen from a persisted probe or `BIN_ENTRY_SAFE_OXYGEN_PCT = 21` (32), harness from persisted inventory/PPE, observer from employed, uninjured workers. Caller-supplied `oxygenPct`, `harnessUsed`, `standbyObserver` are ignored and echoed in `ignoredArgs` (94-96).
- `#performBinEntry` (160-217) evaluates the gate and always calls `recordBinEntry`, so denied entries are audited with `allowed:false`; `registry/operations.ts` returns `ENTRY_DENIED` for a blocked entry.

**Runtime probe.** `binEntryAllowed(18,true,false,false)` → `{allowed:false, reasons:['oxygen below 19.5%','crusted or bridged grain must be broken externally','safety harness required','standby observer required']}`. **[runtime-probed]**

**What works / gaps.** Hard enforcement with forged-argument rejection. Gap: `crustedGrain` is still taken from the caller (`bin-entry.ts:91`) and documented as "an on-site physical observation" — a self-declaration the agent can set false. **[source-verified]**

**Fix (Low).** Derive crusting from persisted wet-holding/storage state, or require an explicit work-order confirmation before allowing entry.

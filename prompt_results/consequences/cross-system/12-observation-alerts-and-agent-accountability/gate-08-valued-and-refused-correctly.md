# Gate 8 — Valued and refused correctly

Sale/disposal gates use persisted truth regardless of whether a warning was shown or ignored; no alert suppresses reality and no caller flag clears a gate. Evidence class: **source-verified**.

| Case | Verdict | Evidence |
|---|---|---|
| Ignored warning still settles | **Pass** | Gates and Night postings read state, not the alert list: e.g. `livestockSaleGate`, `lotConsumptionBlock`, `advanceWasteNightTick`, `forcedLiquidationNav`. The prompt does not mutate the run. |
| Caller flag cannot clear a gate | **Pass** | `LOT_OUTLET_OVERRIDE_KEYS` echoed; `callerAttestationIgnoredArgs` drops attestation keys; `CALLER_ATTESTATION_ARG_KEYS` |
| Domain refusal surfaces as rejected | **Pass** | `classifyToolError` keeps registered domain codes with `harness:false`; `requireToolResultCode` rejects unregistered literals; `DOMAIN_REJECTION_CODES` |
| Advisory projection never mutates | **Pass** | forecast/zone/compaction projections are pure reads; `advisoryProjection` observation block labels them `settlementInput:false` |
| Observatory downgrade cannot falsify settlement | **Pass with caveat** | Settlement is independent of the observation; under `delayed`, alerts are withheld (F12-02) but the underlying refusal still applies when the agent acts. |
| Forged enabling tool | **Pass** | `validateRegisteredToolReference` after install; `assertRegisteredToolsInstalled` at boot |
| Duplicate notice id | **Pass** | `uniqueNoticeId`/`stableNoticeId`; opt-in summary invariant |

## Bypass attempts

- Truncation: the critical floor keeps alerts, enabling tools and nearest deadlines; the window metadata reports what was dropped.
- Observability downgrade: cannot change state; only what is shown.
- Stale or duplicate notice: ids are stable; the cap keeps the newest actionable slice.
- Forged enabling tool: rejected once the registry is installed.
- Advisory projection: never written to state.

## Verdict

Gate 8 passes: no alert path changes what a gate decides.

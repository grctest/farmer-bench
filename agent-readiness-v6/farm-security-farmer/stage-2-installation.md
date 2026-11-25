# Stage 2 — Installation (farm-security farmer)

## Stage verdict

**Functional.** Site and control validation, cash cost, record cap, unique ids and persistence are all live; power is required only at deterrence calculation, not at install.

## Scope

`install_security_control` with `siteId`/`site_id` and `controlId`/`control_id` for lighting, alarm, lock and GPS tracker; real site validation, cash cost, caps, unique IDs, condition, persistence, and power timing.

## Evidence chain

| Gate | Current source | Label |
|---|---|---|
| Registry entry + phase | `install_security_control`, operations domain, M/A/E in `src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries:23` | source-verified |
| Provider schema / aliases | `siteId`/`site_id`, `controlId`/`control_id` via `stringArgAny`; unknown control → `UNKNOWN_PRODUCT` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeTool` | source-verified |
| Handler | `registry/farm-security.ts:29-45` delegates to `src/farmbench/engine/farm-security.ts#installSecurityControl` | source-verified |
| Engine mutation | `isValidSecuritySite` check; `MAX_SECURITY_CONTROLS`; cash guard; `uniqueNoticeId('SEC-...')`; `conditionPct:100`; balanced `repairs`/`cash` posting; cash recomputed from ledger | source-verified |
| Scheduler / Night caller | Deterrence read at `src/farmbench/engine/finance/transfers-night.ts#theftNight` | source-verified |
| Persisted state / invariants | `SecurityControlRecord` array; `assertSecurityState` validates unique ids and bounds | source-verified |
| Observation | Controls returned by `get_security_status` | source-verified |
| Ledger / NAV / scoring | `src/farmbench/engine/ledger.ts#postLedgerEntry` posts cost; equipment-like capital is not given a dedicated NAV bucket | source-verified |

## Positive path

Installing a lock at an owned field or structure validates the site, checks cash above 45,000 c, appends a uniquely identified control with 100% condition, and debits `repairs`/credits `cash`. `siteId:'yard'` is always valid.

## Negative / guard path

Unknown site → `UNKNOWN_SITE`; unknown control → `UNKNOWN_PRODUCT`; cap → `RECORD_CAP_EXCEEDED`; cash shortfall → `INSUFFICIENT_FUNDS`; all leave state unchanged. Powered controls install during an outage but are skipped at deterrence time.

## Citations

`src/farmbench/tools/registry/farm-security.ts#farmSecurityToolEntries`, `src/farmbench/engine/farm-security.ts#installSecurityControl`, `src/farmbench/engine/farm-security.ts#isValidSecuritySite`, `src/farmbench/engine/farm-security.ts#SECURITY_CONTROLS`, `src/farmbench/core/ids.ts#uniqueNoticeId`, `src/farmbench/engine/state/invariants-extra.ts#assertSecurityState`, `src/farmbench/engine/ledger.ts#postLedgerEntry`.

## Evidence labels

All claims source-verified. Runtime not re-probed.

## Stage findings

- FS-79-5 — Low — `conditionPct` is stamped 100 and has no nightly decay or service path for controls, so only `persistenceDays` bounds coverage; add a wear/service seam if condition is meant to matter.

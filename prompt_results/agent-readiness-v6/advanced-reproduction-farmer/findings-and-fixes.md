# Findings and fixes

All findings are **source-verified** against current `src/farmbench`. Runtime behaviour **not re-probed**. Severity: Critical (core-loop blocker, state corruption, harness crash, money mint), High (advertised capability dead, materially misleading, economically exploitable, major compliance gap), Medium (partial mechanic, hidden state, material friction), Low (localized schema/document/helper drift).

## F1 - Medium - Live timed AI never receives a sire/semen/nitrogen selection

- Evidence: `src/farmbench/engine/labor-system.ts#runNightDomainPasses` calls `advanceReproductionNight(next, clock, seed)` with no `insemination`; `src/farmbench/engine/advanced-reproduction.ts#advanceReproductionNight` calls `syncProtocolConception({args:{}, tMaxC})`; `src/farmbench/engine/livestock-genetics.ts#syncProtocolSireSelection` is otherwise uncalled.
- Impact: semen SKU is always `standard`, sire is empty, nitrogen-tank factor is always 1 - the conception-probability seam is inert.
- Fix: pass `{sireId, semenSku, nitrogenTankLevelPct}` from genetics/inventory (or new tool arguments) into `advanceReproductionNight`.
- Positive regression: a premium semen SKU and a half-empty tank change the computed `chance` for the same herd/day.
- Negative regression: unknown SKU falls back to `standard` and never throws.

## F2 - Medium - The 8-protocol cap is a lifetime cap because completed records are never pruned

- Evidence: `src/farmbench/engine/advanced-reproduction.ts#scheduleSyncProtocol` counts `protocols.length` against `FOUNDATION_BOUNDS.maxSyncProtocols`; no pruning exists; `src/farmbench/engine/state/invariants-extra.ts#assertExpansionState` enforces the same total.
- Impact: after eight lifetime protocols a herd can never book another, even when all are completed.
- Fix: retain only the most recent completed protocols (or count `!completed` only) and mirror the rule in the invariant.
- Positive regression: eight completed protocols then a ninth booking succeeds.
- Negative regression: nine simultaneous records still fail the cap/invariant.

## F3 - Medium - Embryo transfer skips breeding readiness

- Evidence: `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` checks only `recipient.breeding.status`; `#scheduleSyncProtocol` additionally calls `isBreedingReady` (age/condition via `BREEDING_WINDOWS`/`breedingReady`).
- Impact: an under-age or low-condition recipient can be implanted and calve.
- Fix: reuse `isBreedingReady(recipient)` before charging.
- Positive regression: a mature, conditioned, open recipient succeeds.
- Negative regression: a day-old calf recipient returns `BREEDING_NOT_READY` and is not charged.

## F4 - Medium - Embryo transfers are unbounded and the donor side is unrecorded

- Evidence: no cap check in `transferEmbryo`; `FOUNDATION_BOUNDS` (`src/farmbench/engine/state/foundation-seams.ts`) has `maxSyncProtocols` but no transfer cap; `assertExpansionState` validates transfer day/success only; the donor gets only a genetics stamp.
- Impact: unbounded per-herd record growth and a one-sided audit trail for a 250,000-cent operation.
- Fix: add `maxEmbryoTransfers`, enforce it in `transferEmbryo` and the invariant, and record the donor-side flush (or document the read-only donor as intended).
- Positive regression: transfers stop at the cap with `RECORD_CAP_EXCEEDED`.
- Negative regression: the invariant rejects a transfers array over the cap.

## F5 - Low - AR-01 no longer reproduces, but `donorHerdId` survives schema narrowing by accident

- Evidence: `REPRODUCTION_HANDLER_ARG_KEYS` in `src/farmbench/tools/input-schema-fallbacks.ts` supplies `protocolId`/`protocol_id`, `donorHerdId`, `recipientHerdId`; `src/farmbench/tools/registry.ts#mutationToolArgKeys` keeps them only when a word appears in the description (`donorHerdId` matches on "herd", not "donor"). `TOOL_ARG_ALIASES` in `src/farmbench/tools/registry-types.ts` maps `donorId`/`recipientId`.
- Impact: today the keys are admitted; a description edit would silently drop the donor field.
- Fix: hand-written `inputSchema` for `transfer_embryo` declaring both herd ids.
- Positive regression: schema exposes `donorHerdId` and `recipientHerdId` regardless of description text.
- Negative regression: an unrelated tool's description change cannot affect this schema.

## F6 - Low - ET forecast parturition row clamps to day 365 of the same year

- Evidence: `src/farmbench/engine/advanced-reproduction.ts#transferEmbryo` writes `dueDay: Math.min(365, clock.day + gestationDays)` with `dueYearIndex: clock.yearIndex`, `forecastOnly: true`.
- Impact: a transfer after day ~82 publishes a compressed same-year due date. The real birth path (`herd.breeding.daysBred` via `advanceHerdGestation`) is unaffected.
- Fix: compute the due date with the same year-rollover arithmetic as `scheduleSyncProtocol`.
- Positive regression: a day-300 transfer forecasts the next year's correct day.
- Negative regression: the forecast row still never drives the birth.

## Prior-finding status

| Prior id | Claim | Current status |
| --- | --- | --- |
| AR-01 | Closed provider schemas omit `protocolId`/`donorHerdId`/`recipientHerdId` | **Not reproducible**: keys are in `TOOL_ARG_KEYS_BY_NAME` and the closed validation key set. Residual fragility F5. |
| AR-02 | `aiDay` clamped to day 365 | **Not reproducible** at `scheduleSyncProtocol` (year rollover handled). Residual same-year clamp in the ET forecast row (F6). |
| (prior) | Missing unique transfer id | Resolved: `ET-<year>-<day>-<recipient>-<globalTransfers+1>`. |

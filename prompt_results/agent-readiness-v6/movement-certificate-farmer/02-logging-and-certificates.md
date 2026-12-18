# Stage 2 — Logging and certificates

**Stage verdict: Fully functional** (engine/handler path), with a provider-schema discovery gap recorded as MV-F3.

`manage_livestock action=movement` (and its `movement_permit`/`movement_paperwork` intent) issues a state-minted certificate and appends one movement record in the same synchronous handler. Caller-supplied `certificateId` and "clear" flags are ignored and echoed, not honoured.

## Public tool / action and exact schemas

- Tool: `manage_livestock` — `src/farmbench/tools/livestock/livestock.ts#livestockToolEntries` order 81, domain `livestock`, phase `M/A/E`, description explicitly advertises `movement (certificateId, toPremisesId, counterpartyId, unreported)`.
- Availability: `state.livestock.length > 0`, `prerequisite: 'livestock'` (`hasDomain`).
- Dispatch: `manageLivestock` (`registry-livestock.ts:251`) — `action = stringArg(input,'action')`, `herdId = stringArg(input,'herdId')` (:257-260); `LIVESTOCK_ACTION_HANDLERS` at :3631-3642; unclaimed actions fall to `manageLivestockFollowups` (:404).
- Action aliases: `registry-livestock-followups.ts#movementFollowup` (:143-398) registered in `FOLLOWUP_HANDLERS`-style table at :1600-1604. `report_disease`/`reportable_disease`/`disease_order` and `standstill`/`standstill_status` are distinct aliases handled in the same layer.
- Arguments read by the handler (source-verified):
  - `herdId` — `stringArg` at registry-livestock.ts:258.
  - `head` / `headCount` / animal scope — `numberArg(input,'head', numberArg(input,'headCount', scope.animalIds?.length ?? herd.head))` (followups.ts:183-187); `parseAnimalScope` (cohorts.ts#parseAnimalScope) accepts `animalIds`/`tag`/`cohortId`.
  - `toPremisesId` / `destinationPremisesId` — `stringArgAny` (followups.ts:151-155).
  - `counterpartyId` / `buyerId` — `stringArgAny` (followups.ts:156).
  - `certificateId` — **ignored**: `ignoredCertificateId` list (followups.ts:159-160), echoed in `ignoredArgs` (:236-241).
  - `note` — `stringArg(input,'note') || 'movement certificate issued'` (followups.ts:195).
  - `unreported` — boolean or string `'true'` (followups.ts:196-198); guarded violation path, not a legal bypass.
  - Clear flags `certificateOnFile`, `clearStandstill`, `standstillCleared`, `quarantineCleared`, `withdrawalCleared`, `withdrawalComplete` — forwarded into the permit only to be echoed in `ignoredArgs` (`IGNORED_MOVEMENT_CLEAR_FLAGS`, `livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS`, :85-106).

## Engine mutation trace

- `issueMovementCertificate` (`livestock-movements.ts#issueMovementCertificate`, :258-410):
  - validates integer `head > 0` and `head <= herd.head` before any standstill branch (:281-302);
  - computes `arrivalStandstill(herd.movements, ordinal, herd.purchaseOnFile)` and `standstill = disease.quarantined || arrival.blocked` (:263-277);
  - withdrawal is state-derived from `checkLivestockSaleAllowed` when `currentTick` supplied (:269-276):
  - certificate id comes from `movementCertificateId` (high-water over persisted movement ids + certificate ids, :108-124) — never from the caller;
  - normal path calls `appendHerdMovement` with `kind:'transfer'`, `certificateId`, engine-minted premises/counterparty (:385-400);
  - T7 avian-ban evasion path (`unreported:true` + `high_path_ai` + layer/broiler) commits the move, persists `evasionMarker`, refuses while withdrawal active, and returns `evasion:{pathogen}` (:303-363). The follow-up prices it via `postEvasionFine`, `recordViolation('avian_evasion')`, notices and possible spread to a contacted flock (followups.ts:276-355).
- `appendHerdMovement` (`livestock-movements.ts#appendHerdMovement`, :128-198): integer/date/animalIds guards; `id: input.id ?? nextMovementId(herd)`; persists `certificateId` only when supplied by the engine; appends then trims to `HERD_MOVEMENT_CAP=256`, re-pins the earliest purchase row by `rowOrdinal` (`:165-182`), and refreshes `purchaseOnFile` from the earliest purchase (`:183-192`).
- `certificateForHerd` (`livestock-movements.ts#certificateForHerd`, :439-478): native herds self-certify (`CERT-NATIVE-<herdId>`); otherwise chooses the newest certificate with `candidateOrdinal <= ordinal`, including `purchaseOnFile.certificateId` when no purchase movement row exists. Consumed by the authoritative sale gate (`livestock-sale-gate.ts:687`).
- `movementPage` (:413-432) clamps page size 1..200 and returns `nextCursor`.
- **Caller-forged ids:** `MovementInput.id` and `.certificateId` are exposed on the interface but no live public caller forwards agent-supplied values; the only `id:`/`certificateId:` calls are engine-minted inside `issueMovementCertificate` (:326, :386) and internal sale/birth/death appenders (grep of all 20 `appendHerdMovement` call sites, source-verified). Duplicate movement ids are rejected by `assertLivestock` (invariants-livestock.ts:343-380).

## Scheduler / Night

No Night scheduler call issues a movement certificate; the Night tick only appends birth/death/mortality movement rows (`livestock-tick.ts:1857,1876,1884`) and advances disease/quarantine clocks. The movement action itself is a synchronous dispatcher call.

## Ledger / NAV / settlement

Ordinary movement paperwork posts **no** ledger entry and does not change NAV directly (source-verified). The evasion path posts a deterministic 25,000-cent fine once per movement via `postEvasionFine` (`livestock-sale-gate.ts#postEvasionFine`, :339-448) keyed by `settlement:livestock-evasion-fine:<movementId>` and mirrored in `extendedSystems.livestockEvasionFines`. The normal mover never touches this path.

## Observation / recovery

- Rejection is non-destructive: `movementFollowup` returns the original `state` on scope error (:171-180) and on permit rejection (:200-243), with `reason`, `standstill`, `withdrawalTicksRemaining`, `enablingTool` and `ignoredArgs`.
- Success returns `certificateId`, `head`, `premisesId`, `certificateSource:'state'`, `head count` (:356-397).
- Chain audit: the handler calls `recordChainAudit(priced, { chainId:'livestock-herd', dutyId:'records', status:'complete', evidenceTool:'manage_livestock', note: 'movement certificate ...' })` (:357-366) — **this write is a no-op**; see MV-F2 / stage 5.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | Pass (discovery gap MV-F3) | One `manage_livestock` registration and alias table; exported schema omits `herdId`, `note`, `destinationPremisesId`, `buyerId` camel spellings |
| Reachable | Pass | `hasDomain('livestock')` and a live herd; no cash/inventory gate for paperwork |
| Executed | Pass | `issueMovementCertificate` → `appendHerdMovement` in the same synchronous call; idempotency via high-water ids and invariants |
| Effective | Pass | A real certificate id is minted and appended; `certificateForHerd` consumes it at sale |
| Observable & recoverable | Pass | Specific codes `STANDSTILL_BLOCK`/`WITHDRAWAL_BLOCKED`/`ANIMAL_NOT_FOUND`/`VALIDATION_ERROR`; `ignoredArgs` echoed; state unchanged on refusal |
| Settled & durable | Pass | 256-row bound and earliest-purchase pin survive tick/phase/year; no double-posting for ordinary moves |
| Repeatable & economical | Pass | Second movement mints a higher high-water certificate; no fee for ordinary paperwork |

## Linked findings

- MV-F2 (High) — chain-audit write no-op / no verification sampling (cross-stage).
- MV-F3 (Medium) — provider-visible schema omits handler-required movement arguments.
- MV-F4 (Medium) — `standstill_status` enabling hint reports only disease quarantine.
- MV-F1 (High) — permit standstill is narrower than the sale gate's (cross-stage).

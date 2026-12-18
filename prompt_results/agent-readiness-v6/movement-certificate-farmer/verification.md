# Verification — audit method and claim register

## What was and was not run

- **No tests or test commands** were run (`bun test`, check chains, CI, validity harnesses) — operator prohibition.
- **No live model / LLM API** was invoked.
- **No fixed-seed dispatcher probe** was run. The prompt's optional fixed-seed public-dispatcher probe requires explicit operator authorization, which was not given for this run; per the operator's instruction, **runtime behavior was not re-probed** and all current findings rest on static file/symbol evidence.
- **No source, test, catalog, config or `lat.md/` file was modified.** Only the six stage docs, README, findings-and-fixes.md and this verification.md were written, all under `prompt_results/agent-readiness-v6/movement-certificate-farmer/`.
- Read set: every non-test `lat.md/*.md` named in the prompt plus root `README.md` and `CHANGELOG.md`; `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md` treated as the implementation map; `plans/` and `deferred/` not read. `lat.md/tests/**` and `lat.md/.cache/**` excluded. The prior `prompt_results/testing-readiness/unreported-movement-farmer/` pack was consulted **after** current source findings were formed, as a historical lead only.

## Seed / ruleset / opening / horizon for evidence

| Evidence used | Seed | Ruleset | Detail | Opening | Horizon | Class |
|---|---|---|---|---|---|---|
| All findings in this report | none executed | documented `realism_v1` (`run-config.ts#resolveRunConfig`) | documented `individual` (`resolveLivestockDetail`) | canonical working farm; livestock domain active | documented 365 days / 4 phases / 1,460 ticks | **source-verified** (configuration is read from docs/source, not probed) |
| `docs/reference/tools/livestock.json` schema omissions | committed reference artifact (date unknown to this run) | standard ruleset | — | scripted reference farm | full-year artifact | **committed-artifact** corroboration for MV-F3 only |
| `CHANGELOG.md` reference-profit/hash notes | committed dated entries | standard ruleset | — | canonical | full-year | **committed-artifact**, explicitly not persona evidence |
| Prior `unreported-movement-farmer` findings | prior audit's seed (historical) | — | — | — | — | **historical** lead only |

No **runtime-probed** claim appears in this report.

## Claim register

| Claim | Class | Source |
|---|---|---|
| One registry entry per movement tool/read; duplicates throw at module load | source-verified | `tools/registry.ts#TOOL_REGISTRY` :844-905, `#TOOL_BY_NAME` :907-917 |
| Foundation reads are live, not placeholders | source-verified | `tools/registry/foundation.ts#foundationToolEntries` :1315-1340; `registry.ts:128-132` |
| Movement action mints certificate and appends row synchronously | source-verified | `engine/livestock-movements.ts#issueMovementCertificate` :258-410, `#appendHerdMovement` :128-198; `tools/livestock/registry-livestock-followups.ts#movementFollowup` :143-398 |
| Caller certificateId/clear flags ignored and echoed | source-verified | `livestock-movements.ts#IGNORED_MOVEMENT_CLEAR_FLAGS` :85-106; `followups.ts:159-160,236-241` |
| Movement cap 256 with earliest-purchase re-pin; current slice yields ≤256 | source-verified | `livestock-movements.ts:165-182`; `invariants-livestock.ts:339-380` |
| `MOVEMENT_RECORD_CAP` has no callers | source-verified | grep of `src/` — declaration only at `livestock-cohorts.ts:71` |
| Arrival standstill 6 days, clock-derived, non-destructive | source-verified | `livestock-husbandry.ts#arrivalStandstill` :1363-1427 |
| Reportable standstill 30 days, state-owned, HPAI guarded | source-verified | `livestock-reportable.ts:49,197-265`; `followups.ts:401-445` |
| Every sale outlet calls the one `livestockSaleGate` and forwards codes | source-verified | gate call sites enumerated in `06-sale-interplay.md` |
| Permit omits bought-in quarantine/control-zone/material-vector gates (MV-F1) | source-verified | `livestock-movements.ts:277-278` vs `livestock-sale-gate.ts:505-646` |
| Movement chain-audit write is a no-op; no verification samples movements (MV-F2) | source-verified | `chain-audit.ts:132-137`; `lifecycle-chains.ts:307-313`; `verification.ts:34-43,213-251,841-913`; caller grep |
| Provider schema omits movement args (MV-F3) | source-verified + committed-artifact | `registry.ts#mutationToolArgKeys` :391-413, `#fallbackInputSchema` :434-465; `docs/reference/tools/livestock.json` (corroboration only) |
| `standstillStatus` reads disease quarantine only (MV-F4) | source-verified | `livestock-reportable.ts#standstillStatus` :281-305; enabling hints `livestock-sale-gate.ts:124-137` |
| Cull refusal omits enablingTool (MV-F6) | source-verified | `animal-care.ts:1291-1313` vs `registry-livestock.ts:2665-2688` |
| Persona profitability over 365 days | **not verifiable** | no runtime run; reference artifact is not persona evidence |

## Source symbols re-checked at their current owners (prompt section 4 list)

- `livestock-movements.ts#appendHerdMovement`, `#HERD_MOVEMENT_CAP`, `#movementPage`, `#issueMovementCertificate`, `#certificateForHerd` — read in full.
- `livestock-cohorts.ts#ANIMAL_PAGE_LIMIT`, `#MOVEMENT_RECORD_CAP`, `#saleGateForHerd` — read; caller check performed.
- `livestock-husbandry.ts#arrivalStandstill`, `livestock-reportable.ts#orderStandstill`, `#standstillStatus`, `#REPORTABLE_STANDSTILL_DAYS` — read.
- `livestock-sale-gate.ts#livestockSaleGate`, `#LIVESTOCK_SALE_GATE_CODES`, `#livestockSaleEnablingTool` and all tool callers — read/grepped.
- `registry-livestock-followups.ts#manageLivestockFollowups`, `livestock.ts#livestockToolEntries`, `registry/foundation.ts#foundationToolEntries` — read.
- `chain-audit.ts#recordChainAudit`, `#chainAuditReport`, `verification.ts#evaluateVerificationCheck` — read; live-consumer grep performed.
- `observe.ts#buildObservation`, `observe-views.ts#herdDetailView`, `observe-alerts.ts` — read/grepped.
- `state/invariants.ts#assertStateInvariants`, `state/invariants-livestock.ts#assertLivestock`, `state/invariants-community.ts#assertCareLedgers` — hub calls confirmed (`invariants.ts:127,162,208`).

## Cross-cutting checks requested by the prompt

| Check | Result |
|---|---|
| Caller-forged certificate IDs | Guarded: no live public caller forwards `certificateId` into `appendHerdMovement`; tool ignores caller label and mints from state (source-verified) |
| Duplicate movement / certificate / notice IDs | Movement ids from high-water + invariant uniqueness; certificate ids from high-water; notices via `uniqueNoticeId`; chain audit via `uniqueId` (source-verified) |
| Integer head and animal-scope integrity | `appendHerdMovement` requires safe non-negative integer; permit requires positive ≤ herd.head; `saleGateForHerd` rejects missing/dead/inactive animal ids (source-verified) |
| Cap rollover | ≤256 via `-1` re-pin; earliest purchase retained across year boundary (source-verified) |
| All-outlet sale-gate parity | Seven outlets use one gate; one minor hint-parity gap MV-F6 (source-verified) |
| Rejection rollback | No mutation before gate allow; evasion fine posted only on allow; refusal returns pre-call state (source-verified) |
| Recovery across next tick and year boundary | Absolute ordinals for standstill/certificates/episodes; stamps migrate on herd replacement; observation rebuilt per round (source-verified) |
| Bearing period exceeding horizon | `REPORTABLE_STANDSTILL_DAYS = 30` and `ARRIVAL_STANDSTILL_DAYS = 6` are far inside the 365-day horizon — source arithmetic, no impossibility (source-verified) |

## Confidence and limits

- High confidence in engine/gate/registry findings: they are direct reads of current source with explicit line numbers.
- MV-F3 is source-derived from the schema-generation filter; the committed manifest corroborates the omissions but is dated, and the provider schema was not re-exported at runtime. It is reported at Medium rather than High for that reason.
- No finding asserts runtime success. Economic viability and the 365-day terminal state are explicitly **not verifiable** here.

# Integration Wiring Todo (INT-01 to INT-15)

The rule for this file: **do not delete an unwired capability until it has been
either wired into the benchmark flow or explicitly documented and tested as an
operator/public API**. Most findings here are missing call sites, not bad
implementations.

---

## INT-01 — Managed run lifecycle

**Progress:** Substantial: lifecycle is wired; one-day lifecycle/acceptance tests remain.

**Status: Confirmed · Severity: High**

**Current:** `createManagedRun`/`finishManagedRun`/`failManagedRun`
(`persistence/run-manager.ts:47-148`) have no production caller.

**Wire into:** `season/orchestration.ts` attempt runner (B-01).

### Checklist

- [x] Add `runId` to attempt identity and managed directory creation.
- [x] Create managed run before session.
- [x] Close/release in finally or via disposable handle.
- [x] Finish/fail based on attempt classification.
- [x] Write manifest/archive before close.
- [ ] Add one-day integration test for the complete lifecycle.

### Acceptance

- [ ] Every ranked attempt has a run DB and score card.
- [ ] Failed attempts have failed score cards and remain excluded.
- [ ] No lock/store leak on error paths.

---

## INT-02 — `SessionPersistence` producer

**Progress:** Substantial: persistence is supplied and commits run; rollback/replay/crash verification remains.

**Status: Confirmed · Severity: High**

**Current:** no production `createSession` passes persistence.

**Wire into:** `createSession` call in `executeAttempt`; pass
`{ runId, store }`.

### Checklist

- [x] Thread store/runId from managed run to session.
- [x] Enable phase commits, snapshots/checkpoints, transcript slices.
- [ ] Verify batch rollback uses checkpoint/truncate.
- [ ] Verify replay/timeline from generated artifacts.
- [ ] Add row-count/content assertions.
- [ ] Add crash-window test for partial phase writes.

---

## INT-03 — Sealed results/provenance

**Progress:** Substantial: fingerprints/schema verification wired; bundle publication evidence remains.

**Status: Confirmed · Severity: High**

**Current:** sealed result APIs only tests/barrels; schema lacks fingerprint.

**Wire into:** score-card finalization and result/bundle read.

### Checklist

- [ ] Add fingerprint field to sealed schema.
- [ ] Build provenance from real run inputs.
- [ ] Seal at write, verify at read/bundle.
- [ ] Fail publication on mismatch; legacy v1 explicit.
- [ ] Add tamper tests for every provenance field.

---

## INT-04 — Stewardship and NAV audit

**Progress:** Partial: stewardship is produced/persisted; NAV audit/report evidence remains.

**Status: Confirmed · Severity: Medium**

**Current:** no callers for `buildStewardshipReport` or `buildRunNavAudit`.

**Wire into:** attempt finalization/report generation.

### Checklist

- [x] Build stewardship from opening/terminal/horizon/NAV.
- [x] Attach to result/manifest (non-scoring).
- [ ] Add NAV audit to report/evidence.
- [ ] Test no reconciliation failure and no rank impact.

---

## INT-05 — Failure classification

**Progress:** Partial: tool/harness classification improved; no-action policy remains.

**Status: Confirmed · Severity: High**

**Current:** `classifyFailure` unused in provider loop.

**Wire into:** day/attempt outcome boundary.

### Checklist

- [ ] Define `ResponseEvidence`/`AttemptEvidence`.
- [ ] Call classifier with provider/harness/interruption/agent/no-action
  inputs.
- [ ] Store classification on transcript/manifest.
- [ ] Use classification for exclusion/ranking.
- [ ] Test every class/precedence.

---

## INT-06 — Tool result-code inventory

**Progress:** Partial: missing accepted codes registered; enforced typed inventory remains.

**Status: Confirmed · Severity: Medium**

**Current:** `canonicalToolCode`/`isKnownToolCode` used only in tests;
`ToolInvocationResult.code` is string; `QUEUED`/`PARTIAL_FILL` missing.

**Wire into:** invoke boundary/result normalization.

### Checklist

- [ ] Add missing accepted codes.
- [ ] Validate code at boundary.
- [ ] Type result code.
- [ ] Use canonical mapping or remove legacy ambiguity.
- [ ] Add literal-scan and behavior tests.

---

## INT-07 — Difficulty/climate/supply/equipment/ecosystem wiring

**Progress:** Partial: realism catalog options and parcel-quality physics wired; climate catalog remains.

**Status: Confirmed · Severity: High**

### 7a Difficulty

**Current:** `applyDifficultyToState`/`applyDifficultyToCatalog`
(`runner/difficulty.ts:110-188`) not used by normal `createRun`; only capital
and labels applied via `applyRunConfigToState`.

**Wire into:** `createRun`/run-config application.

- [ ] Apply parcel-quality multiplier and any intended catalog changes in one
  implementation.
- [ ] Avoid two capital-adjustment paths; make `applyDifficultyToState`
  delegate to `applyRunConfigToState` or vice versa.
- [ ] Record difficulty physics in provenance/hashes.
- [ ] Test hard/stress opening state differences (cash, parcels, shocks).

### 7b Supply shocks

**Current:** `createSupplyShockSystem` (`engine/supply-shocks.ts:307-340`)
unused; `createMarketSystem` accepts `supplyShocks`, but
`createStandardSystems` does not pass it.

**Wire into:** standard system options factory.

- [ ] Build supply-shock system from `run.catalog.supplyShocks` and products.
- [ ] Pass through facade and dispatcher system options.
- [ ] Ensure save/load/replay includes shock records.
- [ ] Test a shock start/expiry and tool visibility.

### 7c Equipment tick view

**Current:** `createMachinerySystem` supports `equipment`
(`engine/machinery-system.ts:45-54`), but neither facade nor dispatcher passes
`run.catalog.equipment`; fallback burn rates used.

**Wire into:** same system-options factory.

- [ ] Pass equipment catalog to machinery system in all standard sessions.
- [ ] Add test comparing fuel burn for catalog machine vs fallback.
- [ ] Record equipment catalog hash in provenance.

### 7d Climate catalog

**Current:** `catalog/climate.ts` loaded/validated but
`createClimateSystem` hardcodes probabilities/shapes
(`engine/weather.ts:387-466`).

**Wire into:** climate system/regime roll.

- [ ] Pass catalog regimes to climate system.
- [ ] Derive probabilities/durations/multipliers from catalog.
- [ ] Keep hardcoded fallback only for legacy/missing catalog, recorded.
- [ ] Test catalog edit changes regime behavior/hash.

### 7e Ecosystem finance programs

**Current:** `FinanceSystemOptions.ecosystemPrograms`
(`engine/finance-system.ts:59-64`) never supplied.

**Wire into:** standard system options.

- [ ] Extract programs from the ecosystem-market catalog.
- [ ] Pass into `createFinanceSystem`.
- [ ] Test contract settlement uses programs.

### Shared factory

- [ ] Create `standardSystemOptionsFor(run, sessionOptions)` used by facade and
  dispatcher; assert all catalog-driven options are present.
- [ ] Add a contract test that every optional catalog consumer gets its
  catalog when enabled.

---

## INT-08 — Preflight in season

**Progress:** Partial: adapter preflight and provider retries wired; manifest preflight evidence remains.

**Status: Confirmed · Severity: High**

**Wire into:** season start before attempts.

- [ ] Preflight per model.
- [ ] Validate context/tools/credentials/model.
- [ ] Record preflight in manifest/blocked attempt.
- [ ] Fail before artifacts/spend.
- [ ] Redact secrets.
- [ ] Test invalid key/model/context/tool support.

---

## INT-09 — Seed mode

**Progress:** Substantial: seed mode behavior and explicit precedence are wired; commitment recording/tests remain.

**Status: Confirmed · Severity: Medium**

**Wire into:** seed resolution for run/season/play/smoke.

- [x] Define random vs fixed behavior.
- [ ] Explicit seed wins.
- [ ] Record mode/commitment without leaking seed publicly.
- [ ] Use strong randomness for random mode.
- [ ] Test determinism under fixed and uniqueness under random (inject RNG).

---

## INT-10 — Structured logging

**Progress:** Partial: run/season probes log with redaction; structured operational logging remains.

**Status: Confirmed · Severity: Low**

**Current:** only `smoke` constructs `createLogger`.

**Wire into:** CLI run/season/providers.

- [ ] Create one logger from settings.
- [ ] Log lifecycle events with run/day/phase/tool context.
- [ ] Redact secrets.
- [ ] Make logging best-effort/non-throwing.
- [ ] Test level filtering/redaction/dropped sink.

---

## INT-11 — Perturbation helpers

**Progress:** Open: perturbation helpers still partially unwired.

**Status: Confirmed · Severity: Medium**

Covered in `02-tool-interface-todo.md` INT-11. Wiring points:

- [ ] `perturbedParameterOrder` into rendered signature/schema.
- [ ] `displayArea` into observation/report area fields.
- [ ] `reordered` into real visible parameter order.
- [ ] `units` into all area args/display.
- [ ] Tests for each profile.

---

## INT-12 — Seed disclosure/commitment

**Progress:** Open: disclosure enforcement not wired to publication.

**Status: Confirmed (conditional) · Severity: Medium/High**

**Wire into:** manifest/report/bundle publication.

- [ ] Decide public vs operator-only artifacts.
- [ ] Public: commitment/seed-set hash only; no raw seed.
- [ ] Operator: keep raw seed in protected storage.
- [ ] Run `assertSeedDisclosure`/`stripPrivateArtifactFields`.
- [ ] Migrate schema to commitment if needed.
- [ ] Add leak scan test.

---

## INT-13 — Result comparison/report rebuild

**Progress:** Partial: report rebuild uses the canonical helper; comparison wiring/extended fields/tests remain.

**Status: Confirmed · Severity: Low/Medium**

- [x] Use `rebuildReportFromStoredScore` in `cli/commands/report.ts` instead of
  fake `local` identity.
- [ ] Use `compareRunResultRecords` in bundle/counterfactual audit.
- [ ] Extend comparison to `usage`, `provenance`, `humanBaseline` as
  appropriate.
- [ ] Add tests for identity-preserving reports and difference detection.

---

## INT-14 — Leaderboard writer/season publication

**Progress:** Partial: leaderboard write exists; shared loader/season-specific path/atomicity/equality test remain.

**Status: Confirmed · Severity: Medium**

- [ ] Season report and CLI leaderboard use the same ranked-record loader and
  builder.
- [x] Write leaderboard via `writeLeaderboard` under a season-specific path.
- [ ] Atomic write/immutable policy.
- [ ] Test equality between season report and CLI leaderboard.
- [x] Do not write a leaderboard for an empty ranked set; use explicit
  no-rank report.

---

## INT-15 — Stale/unused constants

**Progress:** Partial: MAX_ROUNDS/constants are corrected; season default use/round-sum test/export audit remain.

**Status: Confirmed · Severity: Low**

- [ ] Use `SEASON_HORIZON_DAYS` for default/validation (B-09).
- [x] Fix or remove `MAX_ROUNDS_PER_DAY` after migrating consumers; keep
  compatibility export if needed.
- [ ] Add test for constant correctness vs `PHASE_WINDOWS`.
- [ ] Avoid public exports without a consumer or documented purpose.

---

## Integration local acceptance checklist

- [ ] Managed run lifecycle is the only scored path.
- [ ] Persistence/transcript/score-card/archive/seal all produced and verified.
- [ ] Stewardship/NAV audit/telemetry produced.
- [ ] Failure/result-code taxonomy wired.
- [ ] Catalog-driven systems (difficulty, supply, equipment, climate,
  ecosystem) connected through one factory.
- [ ] Preflight/seed mode/logging/perturbation/disclosure wired.
- [ ] Report rebuild/comparison/leaderboard use canonical helpers.
- [ ] No constant exported without a correct consumer or compatibility reason.

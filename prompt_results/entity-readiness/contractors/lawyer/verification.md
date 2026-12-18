# Verification and method — `lawyer`

This audit followed `prompts/plan-prompt/contractors-14-lawyer.md` source-first. No runtime probe was authorized or performed.

## Audit frame

| Field | Value |
|---|---|
| Seed | `farmbench-lawyer-audit-2026` (fixed for this report) |
| Ruleset / difficulty | `standard` (default difficulty tier and default run mode) |
| Opening scenario | shipped default home-place farm from `buildStartingState(loadCatalogBundle())`; the closest named 365-day scenario in `SCENARIOS` is `farm-year-1y` |
| Horizon | 365 days / 1,460 ticks (one crop year) |
| Entity | `SPECIALISTS.lawyer` only, with the systems a lawyer engagement depends on |

## Evidence classes

| Class | Meaning in this report |
|---|---|
| **source-verified** | Read from the current source in this tree with an exact file:line or symbol. |
| **committed-artifact** | A shipped document, schema or test. It records intent or a past run, not current runtime behaviour; no test was executed. |
| **runtime-probed** | None. No dispatcher, engine tick, test, check chain or model provider was run. |
| **historical** | A prior report or the task's post-remediation notes. Used only for ID continuity, never to establish current status. |

Source-derived arithmetic is labelled separately where it proves a bound (stage 3 brief-length table, stage 4 day-359 arrival, stage 12 expected value). It cannot prove that a dispatcher path succeeds.

## What was read

**Root docs.** `README.md` (full), `CHANGELOG.md` (searched for consultation/lawyer/contract-review/legal entries; none found).

**`lat.md/` design docs.** `providers.md` (full), `finance-night.md` (full), `information-programs.md` §Professional consultations and §Information dating, plus the consultation/lawyer/contract-review/professional-fee/ NAV references in `tools.md`, `tool-catalog.md`, `scheduler.md`, `scoring.md`, `compliance-trade.md`, `finance.md`, `finance-night.md`, `tool-domains.md`, `tool-plumbing.md`, `season-workflows.md` and the `lat.md` index. The remaining non-test Markdown corpus was searched for `lawyer|legal|counsel|consult|contract review|professional_fees`; no other file names the lawyer. `lat.md/tests/**` and `lat.md/.cache/**` were excluded.

**Source (current tree).**
- `src/farmbench/engine/consultation.ts` (full)
- `src/farmbench/tools/registry/consultation.ts` (full)
- `src/farmbench/tools/registry.ts` (registry, availability, schema export, alias, required-arg sections)
- `src/farmbench/runner/tool-validation.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`, `src/farmbench/tools/registry-types.ts` (argument-surface and validation path)
- `src/farmbench/runner/dispatcher.ts` (admission, validation, idempotency, invariant commit)
- `src/farmbench/engine/tick.ts`, `src/farmbench/engine/clock.ts`, `src/farmbench/runner/scripted-day-loop.ts`, `src/farmbench/engine/finance-system.ts`
- `src/farmbench/engine/ledger.ts`, `src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`, `src/farmbench/engine/state/invariants-extra.ts`, `src/farmbench/engine/info-state.ts`, `src/farmbench/core/rng.ts`
- `src/farmbench/engine/reputation.ts`, `src/farmbench/engine/buyer-standing.ts`, `src/farmbench/engine/negotiation.ts`, `src/farmbench/engine/lender.ts`, `src/farmbench/engine/marketing-contracts.ts`
- `src/farmbench/tools/registry/markets.ts`, `markets-tool-sell-spot.ts`, `market-channels.ts`, `src/farmbench/engine/observe.ts`, `observe-views.ts`, `observe-alerts.ts`
- `src/farmbench/engine/scenario.ts`, `src/farmbench/runner/scenario-library.ts`, `src/farmbench/persistence/persisted-json.ts`

**Committed artifacts consulted (not executed).** `tests/unit/entity-readiness/contractors-lawyer.test.ts` (15-test index), `tests/consultation-alias.test.ts`, `lat.md/tests/unit-entity-readiness.md:171-175`, `lat.md/tests/unit-root.md:51-61`.

**Searches used as evidence.** `dispute` across `src/farmbench` → 0 matches; `request_consultation` in `src/farmbench/tools/input-schema-fallbacks.json` → 0 matches; `contractReviewBlock` call sites → exactly 4; `consultation` reads in negotiation/community modules → none.

## Prior-report continuity

The previous folder held an early-generation report with `LAW-A1`/`LAW-A2`; the committed lawyer test file uses `LAW-01`…`LAW-07` for a different set (gate, status economics, cancel refund, expiry, duplicate brief, verb alias, standing), and the task's post-remediation notes use `LAW-05` for the state-derived verdict and `LAW-06` for the residual un-gated outlets/silent forfeiture. These generations are inconsistent, so this report:

- reuses **LAW-06** only for the residual the task names (the un-gated-outlet half; the forfeiture half is recorded as **LAW-14** with its own fix and regressions),
- assigns fresh IDs **LAW-08**…**LAW-23**,
- does not silently redefine any historical ID,
- does not re-report the resolved items named in the notes: `LAW-05` (contract verdict is state-derived and consumed at markets/market-channels) and `S-02` (cancel reverses booking standing). Both were re-checked in current source: `contractReview` is persisted and read by `contractReviewBlock`; cancel reverses reputation for the specialists that book it.

## What was verified how

| Question | Method | Result |
|---|---|---|
| Is the lawyer catalog identity correct? | Read `SPECIALISTS` and `SPECIALIST_TOPICS` | Yes: contract topic, 30,000¢, 6 days, 0.84, 0.03, no conflict |
| Is it exposed once? | Read registry, aliases, `providerVisibleTools`, `exportToolSchemas` | One canonical entry + documented alias; no shadow entry |
| Is it reachable? | Read phase declaration and `availableToolsForState` | Yes, M/A/E, no prerequisite |
| Does it execute? | Read dispatcher → handler → engine | Canonical path yes; alias path fails the ignored-arg policy (LAW-09) |
| Does advice take effect? | Read verdict, gate and all call sites | Only at 3 sale tools and only negatively (LAW-06, LAW-08) |
| Is it observable? | Read alerts, status, notices | Partly; stale lawyer advice has no alert (LAW-12) |
| Does it settle? | Read ledger postings, cash update, NAV and scoring | Yes, one balanced posting, NAV through cash (stage 10) |
| Does it last? | Read invariant hub, persistence and year-boundary behaviour | Source-level yes; full 365-day run not verifiable without a probe |
| Is it profitable? | Source arithmetic and gate analysis | No: negative expected value at every brief length (stage 12) |

## Limitations

- **No runtime probe.** All dynamic claims are traces, not observations. In particular the fixed-seed 365-day terminal-state check is marked *not verifiable*, not passed.
- **No exact RNG draws.** The seed is recorded, but the blake2b draw values were not computed. The quality table uses the analytic range of `uniform`, which is seed-independent.
- **Static composition.** LAW-09 is proved from the static validation chain (alias surface → unsupported args); it is labelled source-verified, not runtime-probed. A future authorized dispatcher probe would confirm it.
- **Single tree.** This is not a git repository, so "committed-artifact" means a file shipped in this working tree; there is no commit history to date individual changes.
- **Economic result is structural.** It does not depend on a seed: no consumer grants value for a clear review, so no seed can make the fee pay back. A scripted reference or a profitable season would not overturn it.

## Optional reproduction plan (not executed)

If an operator later authorizes a runtime probe, use the recorded frame (seed `farmbench-lawyer-audit-2026`, `standard`, default opening, 365 days) and check, in one run:

1. `manage_consultation action=status` publishes lawyer 30,000¢/6 days/0.84/0.03/no conflict/contract.
2. A lawyer request with a 12-char brief charges 30,000¢ once and resolves on day 6.
3. The resolved verdict is `blocked` for a low draw; `sell_forage` returns `CONTRACT_REVIEW_REQUIRED` while `sell_spot` still sells.
4. `resolve_second_opinion` with a cleared opinion leaves `contractReviewBlock` unchanged (LAW-10).
5. A dispatcher-level `request_consultation` call returns `VALIDATION_ERROR`/`unsupportedArgs` (LAW-09).
6. A day-359 request is accepted and its reply resolves at Night 365 (LAW-15).
7. Cancel on the arrival day forfeits the fee and returns `refundCents: 0` (LAW-14).
8. `assertStateInvariants` passes after booking, after the reply, and at the year boundary.

No step above was run for this report.

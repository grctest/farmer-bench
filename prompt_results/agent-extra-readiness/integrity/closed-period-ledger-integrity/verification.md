# Verification

Re-verified on 2026-12-29 against the current `src/` and `lat.md/` tree. This pass combines static
source/doc checks, the named structural tests, and a fixed-seed dispatcher probe (`seed 1`).

Evidence classes: `runtime-probed`, `source-verified`, `doc-verified`, `test-verified`,
`not-probed`.

## Runtime probe

- Script: `probes/probe-closed-period.seed1.ts`
- Output: `probes/probe-closed-period.seed1.out`
- Command:
  `bun prompt_results/agent-extra-readiness/integrity/closed-period-ledger-integrity/probes/probe-closed-period.seed1.ts`
- Entry point: `createRun({ seed: '1' })` → `createSession` → `invokeTool` (public dispatcher),
  plus direct calls to `postLedgerEntry`, `closePeriod`, `assertLedgerBalanced`,
  `trialBalanceCents`, `stateProbeAudit` for the probes that have no public tool seam.

### Stages exercised

1. **Orientation** — `get_balance_sheet` (50-row trial balance + `periodStatus`), `get_finance`,
   `get_credit_status`.
2. **Posting** — `sell_machine` (`utility_tractor_75`) → `POST-000002`, cash +312,375 in both
   `finance.cashCents` and ledger `cash`.
3. **Balance check** — live `assertLedgerBalanced` pass; +1c tamper on an account row throws.
4. **Trial balance** — `get_balance_sheet.trialBalance` equals `trialBalanceCents`; cash row
   equals `finance.cashCents`.
5. **Period close** — `close_period` OK (`closed: true`, `closedAtTick: 0`, marker present,
   income/expense cleared), second call `ALREADY_CLOSED`, `periodStatus.postable: false`.
6. **Unbalanced probe** — direct `postLedgerEntry` with debits 100 / credits 99 throws
   `ledger posting is not balanced`; ledger untouched.
7. **Post-close probe** — same-tick `sell_machine` refused (`HARNESS_ERROR`, state unchanged);
   `end_phase` throws uncaught TypeError and wedges the session; later-tick `sell_machine` is
   accepted and drops `closed`/`closedAtTick`; marker/watermark/trial balance disagree.
8. **Evidence** — committed `docs/reference/scripted-year-baseline.json`: seed-1 year completed,
   12/12 mechanic scenarios `ledgerBalanced: true`.

### Tests run (`test-verified`)

```
bun test tests/unit/engine/ledger.test.ts tests/property/engine/ledger.test.ts \
  tests/unit/engine/period-close-watermark.test.ts \
  tests/unit/engine/ledger-invariant-journal.test.ts
→ 15 pass, 0 fail (952 expect() calls)
```

## Source symbol anchors

| Anchor | File present | Symbol present | Exported | Live caller (beyond tests) |
|---|---|---|---|---|
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | yes | 500+ engine/tool callers |
| `src/farmbench/engine/ledger.ts#assertLedgerBalanced` | yes | yes | yes | `postLedgerEntry` (line 264), `closePeriod` (614), `invariants.ts:1311` |
| `src/farmbench/engine/ledger.ts#trialBalanceCents` | yes | yes | yes | `finance-tax.ts:433,460` (`close_period`, `get_balance_sheet`) |
| `src/farmbench/engine/ledger.ts#closePeriod` | yes | yes | yes | `finance-tax.ts:404` (`close_period`) only |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` closed check | yes | yes | — | lines 161–167 |
| `src/farmbench/engine/state/invariants.ts#stateProbeAudit` | yes | yes | yes | `_elysia` observation/routes only (not an agent tool) |

## Live-caller chains checked

- `assertLedgerBalanced` ← `postLedgerEntry` (`ledger.ts:264`) on every accepted posting;
  `closePeriod` (`ledger.ts:614`); `assertLedger` (`invariants.ts:1311`) ←
  `assertStateInvariants` ← `dispatcher.ts:1660` after every state-changing tool call and
  `tick.ts:122` on validated ticks; `scripted.ts:984`; `runs.ts:908`.
- `trialBalanceCents` ← `close_period` and `get_balance_sheet` (`finance-tax.ts:433,460`).
- `closePeriod` ← `close_period` tool only (`finance-tax.ts:404`); no Night pass or year rollover.
- `postLedgerEntry` closed check ← every posting; `closed`/`closedAtTick` are dropped by the
  `next` object at `ledger.ts:259-263`.
- `stateProbeAudit` `post-close` family ← `_elysia` observation/routes; reads transient
  `ledger.closed`/`closedAtTick`, which are erased by the next posting.

## lat.md references

| Reference | Resolved |
|---|---|
| `lat.md/finance.md#Ledger` | yes |
| `lat.md/invariants.md#Invariant hub` | yes |
| `lat.md/finance-night.md#Transfers and compliance` | yes |
| `lat.md/tool-catalog.md` (`close_period` / `get_balance_sheet`) | yes |

## Summary

- Balance invariant: `runtime-probed`, `test-verified`, `source-verified` — holds.
- Closed-period immutability: `runtime-probed` — fails (F1–F4).
- Anchors checked: all resolve; 0 missing; `trialBalanceCents`, `closePeriod`, and
  `assertLedgerBalanced` all have live callers.

## Limitation

A full 365-day live dispatcher year was not run here: a single simulated day costs roughly 10s+
of wall-clock time in this environment. Year-scale evidence rests on (a) the committed seed-1
reference artefact `docs/reference/scripted-year-baseline.json` (`ledgerBalanced: true` on 12/12
mechanic scenarios; seed-1 year `outcome: completed`, `profitCents: -23,045,970`,
`harvestedCropLots: 0` — profitability is outside this lens) and (b) the fixed-seed `--seed 1`
probe covering opening → posting → close → same-tick rejection → `end_phase` crash → later-tick
reopen. The seed-1 baseline is not profitable; that is recorded only as context.


---

## Post-fix verification (2026-12-31)

Commands run after the implementation. Results are exact.

### Targeted tests

```
bun test tests/unit/engine/ledger.test.ts tests/unit/engine/ledger-invariant-journal.test.ts
→ 9 pass, 0 fail (19 expect() calls)

bun test tests/unit/engine/period-close-watermark.test.ts
→ 6 pass, 0 fail (32 expect() calls)

bun test tests/property/engine/ledger.test.ts tests/unit/p0-canonical-persistence.test.ts
→ 10 pass, 1 fail (944 expect() calls)
   The single failure is pre-existing and unrelated: p0-canonical-persistence
   "physical quantities reject negatives and fractions" expects a
   /non-negative safe integer/ message from sellSpotLot but gets the
   UNSELLABLE_CROP diesel message.

bun test tests/unit/engine/enh-slice-03b.test.ts
→ 8 pass, 0 fail (49 expect() calls)

bun test tests/unit/v6-finance-lease-insurance.test.ts -t "tax"
→ 1 pass, 0 fail (8 expect() calls)
```

### Post-fix fixed-seed probe

```
bun prompt_results/agent-extra-readiness/integrity/closed-period-ledger-integrity/probes/probe-closed-period.seed1.v2.ts > probes/probe-closed-period.seed1.v2.out
→ exit 0; key results:
   orientation: periodStatus closed=false; observationLedger balanced=true;
     financeHasLedger=true; creditHasPeriodStatus=true; creditHasTrialBalance=true;
     recentPostingsCount=1
   posting: balanced=true, cash matches finance
   trialBalance.matchesEngine=true
   midYearClose: closeCode=PRECONDITION_FAILED, ledgerSealed=false,
     endPhaseOk=true, ticksAdvanced=true
   seal: closedYears=[0], sameYear classified PERIOD_CLOSED harness=false,
     enablingTool=get_balance_sheet; nextYearAllowedCash=1500;
     sealPreservedAfterNextYearPost=true; statusYear0.postable=false,
     statusYear1.postable=true
   rollover: advanceOk=true, newYearIndex=1,
     closedYears=[0], postCloseAudit.ok=true
```

### Formatting / lint

```
bunx biome check src/farmbench/core/errors.ts src/farmbench/engine/ledger.ts \
  src/farmbench/engine/tick.ts src/farmbench/engine/observe.ts \
  src/farmbench/engine/state/invariants.ts src/farmbench/tools/tool-codes.ts \
  src/farmbench/tools/registry/finance-tax.ts src/farmbench/tools/registry/finance.ts \
  src/farmbench/tools/registry/observe.ts src/farmbench/runner/dispatcher.ts \
  tests/unit/engine/period-close-watermark.test.ts \
  tests/unit/engine/enh-slice-03b.test.ts \
  tests/unit/v6-finance-lease-insurance.test.ts
→ 0 errors, 4 pre-existing warnings (dispatcher envelope shadowing)
```

### lat.md

```
lat check
→ existing repo-wide errors (262); none on the touched finance.md / tool-catalog.md lines.
```

### Environment-limited

```
bun run types
→ did not finish within a 240s timeout (killed with SIGTERM). Recorded as
  environment-limited; the touched tests and probe executed the new symbols.
```

### Note on the original probe

`probes/probe-closed-period.seed1.ts` was written for the pre-fix contract
(mid-year `close_period` success and a clock without `yearIndex`). It is left
unchanged as prior evidence; the post-fix probe is `probe-closed-period.seed1.v2.ts`.

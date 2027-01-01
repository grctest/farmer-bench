# The prevented-planting-indemnity farmer

Audit of prompt 69 (`prompts/sales-prompts/69-prevented-planting-indemnity-farmer.md`):
can APH history, premium subsidy shares, and prevented-planting notice/dedupe rules
settle one honest indemnity that is authority-bound and cannot be inflated by the caller?

Re-derived from the current tree on 2026-12-30 (source + fixed-seed `--seed 1` probes).

## Verdict

**Ready — all findings from the 2026-12-30 audit are enforced in the current tree.**

- Coverage math (APH, guarantee, 55/60% factor, acre caps, one-claim-per-policy/event/year): **source-verified + runtime-probed**.
- Premium split: the payable wall now quotes the same producer-paid `premiumCents` that billing charges (**F1 fixed**).
- Year-end settlement: a lawful prevented-planting year settles at zero with no `INSURANCE_FRAUD` notice (**F2 fixed**).
- Peril authority: `claim_prevented_planting` refuses caller-armed catalog events; only a rolled peril qualifies (**F3 fixed**).
- Settlement-time indemnity recompute now resolves hyphenated policy ids and cannot be bypassed (**F4 fixed**).
- APH history backfill, the prevented-planting notice obligation, the published hazard set, the exclusive event window and the stale regression test are all fixed (**F5–F10**).

Full per-finding status, files changed and test/probe evidence are in
[findings-and-fixes.md](findings-and-fixes.md#implementation-status--2026-12-31). The original
2026-12-30 audit verdict (conditionally ready) is retained below as historical evidence.

### Original 2026-12-30 audit verdict (historical)

**Conditionally ready — the core coverage math is engine-derived and caller-proof, but three
medium defects distort the observation surface and one free caller-controlled event seam remains.**

- Coverage math (APH, guarantee, 55/60% factor, acre caps, one-claim-per-policy/event/year): **source-verified + runtime-probed**.
- Premium split: the payable wall under-reports the billed premium by the subsidy share (48% at 80% coverage) — **runtime-probed**.
- Year-end settlement flags a legitimate prevented-planting year as `INSURANCE_FRAUD` — **runtime-probed**.
- `arm_disaster_campaign` (eventId branch) lets a caller manufacture a qualifying peril for free — **source-verified**.
- Settlement-time indemnity recompute is dead for default `POL-<n>` ids — **source-verified**.

## Evidence classes

| Class | Meaning |
|---|---|
| `doc-verified` | Matched against `lat.md/` and `README.md`. |
| `source-verified` | Read in the current `src/` tree. |
| `runtime-probed` | Reproduced on a fixed seed via the public dispatcher. |
| `not-probed` | Not exercised in this pass (blocker stated). |

## Report contents

- [stage-1-orientation.md](stage-1-orientation.md) — status exposes APH history, coverage ladder, subsidy split and filing deadline.
- [stage-2-aph-authority.md](stage-2-aph-authority.md) — `aphYieldFromHistory`, history averaging, backfill, caller-yield resistance.
- [stage-3-premium-split.md](stage-3-premium-split.md) — `insurancePremium` / `insuranceSubsidyCents` and the live premium authority.
- [stage-4-dedupe.md](stage-4-dedupe.md) — `preventedPlantingClaimKey` and multi-day event dedupe.
- [stage-5-outcome.md](stage-5-outcome.md) — one real cash posting vs unfiled/duplicate paying nothing.
- [findings-and-fixes.md](findings-and-fixes.md) — severity-ranked findings with exact file/symbol fixes.
- [verification.md](verification.md) — symbol/anchor checks and probe evidence.

## Probes

- `probes/probe-prevented-planting.seed1.ts` (+ `.out`) — enroll, file, claim, settle, duplicate, bill.
- `probes/probe-yearend-audit.seed1.ts` (+ `.out`) — day-365 crop-insurance settlement on a PP year.
- `probes/probe-event-roll.seed1.ts` (+ `.out`) — event roll before corn final planting day 92.
- `probes/probe-fixed-flow.seed5.ts` (+ `.out`) — post-fix end-to-end flow on a naturally rolled seed-5 drought.

## Method

- Read only the non-test `lat.md/` docs plus the repo `README.md` (no `plans/`, `deferred/`, `lat.md/tests/**` or `.cache`).
- Anchors verified against `src/`: `insurance-engine` symbols, tool entries, and night passes.
- Fixed-seed probes run with `bun` against `createRun({ seed: '1' })` and the public tool registry.
- No model provider was invoked.

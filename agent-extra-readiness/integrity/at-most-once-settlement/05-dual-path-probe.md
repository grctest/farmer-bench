# Stage 5 — Dual-path probe

## Question

Hitting both paths on one verified record, do cash and the ledger show one credit or two?

## Intended contract (docs)

`lat.md/finance.md#Night settlement` and `lat.md/finance.md#Ledger`: Night finance is a fixed ordered pipeline and every money movement is a balanced posting. `lat.md/marketing-channels.md#Ecosystem markets`: one-time payment per eligibility.

## What works

- The seed-1 dual-path probe drove the **same** record `ECO-0-1-1` through both paths: enroll → verify (360 credits) → `settle_ecosystem_credits` → advance 4500 ticks past the year-3 contract end where the Night lifecycle runs.
- Result: exactly **one** settlement posting (`Ecosystem credits ECO-0-1-1`, `debit:cash:324000`, `credit:other_income:324000`), `autoSettlePostings: []`, `other_income` credits `324000`, final record `status: 'expired'` with `note: 'credits settled'`.
- The Night-only control arm (no explicit settle, same seed, same 4500 ticks) produced **zero** settlement postings and `other_income 0`; the record expired with `ECOSYSTEM_RECORD_EXPIRED`. So in the shipped default configuration the "second path" contributes no cash at all.
- The focused lifecycle probe shows what the second path *would* do when wired: one `Auto-settle ecosystem credits ECO-0-1-1` posting of `324000` when the note is absent, and zero when the note is present. No combination produced two postings.

## What is broken or missing for an AI agent

- **At-most-once holds in standard only because one path is absent.** The dual-path probe cannot demonstrate two independently working paths with a single guard between them in the default ruleset (stage 3). This is a passing safety property for the wrong reason.
- **A double-credit attempt is not observable in the agent's view.** The only signal is the failed tool envelope `ALREADY_SETTLED`; no notice, no `ECOSYSTEM_CREDITS_ALREADY_SETTLED` code, no observation field. The prompt's question "duplicate posting or idempotency notice, or silent?" resolves to: *silent apart from the tool result*.
- **The ledger cannot be scanned for a duplicate `credits settled` posting.** The two paths' memos differ (`Ecosystem credits …` vs `Auto-settle ecosystem credits …`) and neither contains the literal completion marker; the marker lives only on the record `note`.
- **A realism-v1 end-to-end dual-path probe was blocked** by a 300 s shell timeout (grid ticks), so the wired-path observation rests on the focused `advanceFinancialLifecycles` probe rather than a full realism season.

## Fix

1. Wire `ecosystemPrograms` into standard runs (stage 3 fix) and re-run `probe-04-dual.ts standard yes/no 4500` to obtain two working arms in one ruleset.
2. Emit an idempotency notice on `ALREADY_SETTLED` and surface it through `buildObservation`.
3. Route both paths through one settlement helper with a shared posting memo so a duplicate appears as a second identical `credits settled` posting.
4. Reduce realism grid cost or add a `--cellM 10` probe so the wired path can be observed end-to-end within a normal timeout.

## Evidence citations

`src/farmbench/tools/registry/advanced-systems.ts#settleEcosystemTool:1416-1497`; `src/farmbench/engine/financial-lifecycle.ts#advanceFinancialLifecycles:230-302`; `src/farmbench/engine/observe.ts#buildObservation:667`; probes `probe-04-dual.ts standard yes 4500`, `probe-04-dual.ts standard no 4500`, `probe-05-lifecycle-guard.ts`.

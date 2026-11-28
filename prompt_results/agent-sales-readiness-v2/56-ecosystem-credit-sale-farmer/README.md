# The ecosystem-credit-sale farmer — agentic-readiness re-audit (sales lens)

**Verdict: settlement live and NAV-scored; observation is the decisive defect.** Evidence-gated verification, manual and automatic cash posting, clawback and expiry are real; the no-scored-NAV-bucket premise is stale. The decisive defect is a sales observation that hard-codes the payment quote and evidence count to zero.

## Scope and method
Read root `README.md` and all non-test `lat.md/` docs (no `plans/`, `deferred/`, `lat.md/tests/**`, `lat.md/.cache/**`), then traced every section-3 stage and every named section-4 symbol to its definition and all callers in current `src/farmbench/`. Every gap was re-verified; findings that the current source no longer supports are marked resolved. The prior "no probe" limitation is closed on this re-run.

## Evidence standard (re-run, current source)

Every claim below carries one of three labels:

- **source-verified** — exact `src/farmbench/...` symbol plus its live-caller chain in current `src/` (checked on this re-run, not inherited from the prior sweep).
- **runtime-probed** — a fixed-seed (`--seed 1`) dispatcher or scripted-year probe run on this re-run. The probe harness is `node --import /tmp/opencode/register.mjs /tmp/opencode/<probe>.ts`; the loader shims `bun:sqlite` to Node's built-in SQLite and supplies the `Bun` globals used by catalog loading. No workspace source, config, test or golden artifact was modified by the harness, and no live model provider was invoked.
- **committed-artifact** — `docs/reference/scripted-year-baseline.json` read as committed evidence only; the corresponding scenario was also **runtime-probed** again this re-run where noted.

Prior-sweep findings that the current source no longer supports are marked **NOW-FIXED** in `findings-and-fixes.md` and removed from the active severity list. Stale prompt premises are recorded as Info, never as defects.

## Probe commands used on this re-run

- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56b.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56c.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-probe56d.ts`
- `node --import /tmp/opencode/register.mjs /tmp/opencode/b059-year.ts`

## Document index

| Stage | Document | One-line status |
|---|---|---|
| [stage-1-orientation.md](stage-1-orientation.md) | Stage 1 — Orientation — Records are listed with a real catalog quote, but the sales observation hard-codes payment terms and evidence count to zero. |
| [stage-2-evidence-gate.md](stage-2-evidence-gate.md) | Stage 2 — Evidence gate — Verification is genuinely evidence-gated against filed operations-log entries; unsubstantiated or mismatched claims are rejected. |
| [stage-3-payment.md](stage-3-payment.md) | Stage 3 — Payment — Manual settlement posts the engine-derived quote to cash/other_income and rejects caller price overrides. |
| [stage-4-two-settlement-paths.md](stage-4-two-settlement-paths.md) | Stage 4 — Two settlement paths — Two independent posting authorities share only a mutable note string as their dedup key; both use the same catalog price source. |
| [stage-5-clawback.md](stage-5-clawback.md) | Stage 5 — Clawback — Cancellation debits cash to fines and zeroes the credits; standing is not hit by the exposed tool path. |
| [stage-6-expiry.md](stage-6-expiry.md) | Stage 6 — Expiry — Stale records are expired by a night sweep that can auto-post payment, with a named notice. |
| [stage-7-nav-visibility.md](stage-7-nav-visibility.md) | Stage 7 — NAV visibility — A scored `ecosystemCredits` NAV bucket exists and rebalances; the prompt premise of no scored bucket is stale. |
| [stage-8-settlement-and-evidence.md](stage-8-settlement-and-evidence.md) | Stage 8 — Settlement and evidence — The scripted year posts real credit cash, but the lens counterfactual is a proxy shared with the biogas lens. |
| Findings | [findings-and-fixes.md](findings-and-fixes.md) | Severity-ranked, source-verified and runtime-probed. |

## Top findings

- F-01 (High): observation hard-codes settlementQuoteCents:0 and evidenceLogged:0.
- F-02 (Medium): two posting authorities deduped only by a note string.
- F-03 (Medium): the committed lens is a shared proxy.
- F-04 (Info): prompt premise of no scored NAV bucket is stale.

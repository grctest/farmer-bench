# At-most-once settlement farmer — readiness audit index

Audited the narrow systems lens: **can ecosystem credits be paid twice by the explicit settlement tool and the Night auto-settlement path?** Persona: a fixed-seed (`--seed 1`) agent driving a verified record through explicit settlement then Night, reading the ledger for duplicate `credits settled` postings. No hand-edited finance state; no live model provider.

## Method and evidence labels

- **Source-verified** = live-caller chain traced in current `src/`.
- **Runtime-probed** = `FARMBENCH_DATA_DIR=/tmp/opencode/fb-probe-integ2 bun /tmp/opencode/fb-probes/probe-integ.ts` → `/tmp/opencode/fb-probes/out-integ.json`. Probe setup injected a **synthetic verified ecosystem record** (not finance state) as an explicit precondition; each state was checked with `assertStateInvariants` before use.

## Stage documents

1. [Orientation](01-orientation.md)
2. [Explicit settlement](02-explicit-settlement.md)
3. [Night auto-settlement](03-night-auto-settlement.md)
4. [Record-completion guard](04-record-completion-guard.md)
5. [Dual-path probe](05-dual-path-probe.md)
6. [Related controls](06-related-controls.md)
7. [Ledger reconciliation](07-ledger-reconciliation.md)
8. [Evidence and settlement](08-evidence-and-settlement.md)

## Verdict

**IDEMPOTENT — no double credit observed.** All three paths (`settle_ecosystem_credits`, `expireEcosystemRecordsForState`, `advanceFinancialLifecycles`) check the `note:'credits settled'` marker before posting, and the dual-path probe counted exactly one payment/posting in both orders. Findings concern duplicated guard logic and an unvalidated stored quote, not a double pay. See [findings-and-fixes.md](findings-and-fixes.md).

Top three findings:
1. **Medium** — the completion guard is copy-pasted in three places; no shared settlement helper.
2. **Low** — auto paths pay from `settlementQuoteCents`, which the invariant sweep does not validate; explicit tool pays from the catalog program price.
3. **Low** — Night guard hits are silent (no idempotency notice), unlike the explicit tool's `ALREADY_SETTLED`.

## Documentation grounding

All non-test `lat.md/*.md` plus root `README.md` read. Anchors: `lat.md/marketing-channels.md#Ecosystem markets`, `lat.md/finance-night.md#Lifecycle and household`, `lat.md/enterprise-economics.md#Diversified enterprises`.

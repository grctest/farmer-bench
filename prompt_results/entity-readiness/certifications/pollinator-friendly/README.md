# Pollinator friendly (`pollinator_friendly`) - entity readiness audit

- Prompt: `prompts/plan-prompt/certification-06-pollinator-friendly.md`
- Entity: one certification, `pollinator_friendly` (name "Pollinator Friendly", category `pollinator`, habitat + spray-practice claim).
- Worked example used for every source-derived number in this pack: **seed `1`**, **ruleset `realism_v1`**, **opening scenario `standard`** (canonical `buildStartingState`: field `F-001`, 40 acres, cash 10,000,000 cents, operating line 5,000,000 cents, `baseAcres` corn 20 / soybean 16 / winter wheat 4, no seed inventory, no crop stand, no field history), **horizon 365 days / 1,460 ticks**.
- Evidence classes used throughout: **source-verified** (current source read in this audit), **committed-artifact** (catalog JSON, committed tests, docs), **runtime-probed** (none: no probe was authorized), **historical** (prior reports; never used to establish current status).
- Method: design docs first (`lat.md/**` non-test Markdown, `README.md`, `CHANGELOG.md`), then a source-first re-derivation starting at `TOOL_REGISTRY`. Prior audit reports were consulted only after the current findings were formed, and are cited only for preserved finding ids.

## Verdict

- **Overall: Partially functional.**
- **Technical support:** the certification is a real, catalog-defined, phase-exposed status with a live enrolment handler, a live records handler, a live seeded audit (Night and sale), a live suspension/reinstatement path, a live NAV bucket, and a premium that reaches spot, direct, elevator, specialty, forage and livestock-product settlement. It is not fully functional because (a) the premium proration compares enrolled **acres** with product **sale units** and resets on every sale, (b) the pollinator practice gate is satisfiable by an uncorroborated free-text operations-log entry, (c) the record writer has no cap or dedupe while the invariant caps records at 2,000, and (d) pollinator-specific readiness is not disclosed anywhere in observation.
- **Economic viability: not established.** With the intended one-sale reading, a normal 2,200-bu soybean sale earns about 0.11% instead of the advertised 6% (roughly 2,760 cents against a 40,000-cent fee). Splitting the same crop into sales no larger than the enrolled acres earns the full 6% (about 151,800 cents), so the only profitable path is the proration defect itself. No fixed-seed run was executed, so this is source-derived arithmetic, not measured profitability.

## Findings by severity

| Severity | Count | Ids |
|---|---|---|
| Critical | 0 | - |
| High | 2 | CER-02, PF-N5 |
| Medium | 8 | PF-N2, PF-N6, PF-N7, PF-N8, PF-N9, PF-N10, PF-N11, PF-N15 |
| Low | 6 | PF-N4, PF-N12, PF-N13, PF-N14, CER-07, CER-16 |

Full evidence, fixes and positive/negative regression scenarios are in `findings-and-fixes.md`.

## Stage index

| # | Document | Verdict |
|---|---|---|
| 1 | `stage-01-identity-catalog.md` | Partial - catalog identity and tool exposure are real; `get_programs` does not expose certifications and the premium is flat, not habitat-scaled. |
| 2 | `stage-02-enrolment-eligibility.md` | Partial - enrolment is gated, charged and idempotent, but the practice gate is partly caller-attested and acres are caller-chosen. |
| 3 | `stage-03-record-practice-duties.md` | Partial - records persist and the audit consumes them, but the writer is uncapped, the field-history corroboration branch is dead, and the habitat/spray duty is not re-checked after enrolment. |
| 4 | `stage-04-sale-resolution.md` | Partial - the premium is state-derived and record-gated at the main outlets, but proration is wrong/gameable and three cash crop outlets bypass the resolver. |
| 5 | `stage-05-live-vs-advisory.md` | Pass - `recordCertificationPractice`, `certificationAuditFires`, `suspendCertification` and `certificationRecordsComplete` are all live and consequential; the expiry branch is the one dead path. |
| 6 | `stage-06-observation-alerts.md` | Partial - generic status/record completeness is published, but there is no pollinator readiness card, due date, payment day or correct enabling tool while suspended. |
| 7 | `stage-07-failure-modes.md` | Partial - most rejections are specific, non-destructive and recoverable; the same-day double audit is not. |
| 8 | `stage-08-profit-invariants.md` | Not verifiable at runtime; source-derived arithmetic and invariant read are recorded. |

## What a complete pollinator loop would need

1. A pollinator-specific observation card (practice predicate state, enrolled acres, record due date, premium/proration rule, enabling tool) alongside the welfare and grass-fed cards.
2. A premium proration that compares like units and is capped once per crop year, with the basis published in every sale result.
3. A habitat/low-drift gate that reads persisted, corroborated work instead of caller-declared ticket fields or a free-text log.
4. A record writer that dedupes and caps before the invariant can throw, and an `annual_record_requirement` contract that re-checks the habitat/spray practice each year.
5. One audit lifecycle shared by the Night, sale and labor-packet paths so one records gap cannot be fined twice in a day.

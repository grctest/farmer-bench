# Grazing disaster aid (`grazing_disaster`) entity audit

- Prompt: `prompts/plan-prompt/program-07-grazing-disaster-aid.md`
- Entity under audit: the `grazing_disaster` government program and its payment path only. Narrow question: does it pay once from its own pool for a qualifying forage loss with pasture evidence, rather than being a second copy of feed aid?
- Evidence frame (recorded, **not executed**): fixed seed **7**, `standard` ruleset, default opening scenario (no pre-existing pasture assignment, aid filing, acreage report or insurance policy), horizon **365 days / 1,460 ticks / 4 phases per day**. Seed 1 or generic reference profitability is not assumed to prove the entity.
- Method: source-first static audit. No `bun test`, no full check chain, no live model provider and no fixed-seed dispatcher probe (not authorized). **Runtime behavior was not re-probed.** No source, test, catalog, config or `lat.md/` file was modified.
- Labels: **source-verified** for every current claim below; **historical** only where prior-audit text is quoted. There are no **runtime-probed** or **committed-artifact** claims in this report.

## Overall verdict

**Partially functional**

- **Technical support:** grazing has its own rate (`6,000c/acre`) and pool (`1,500,000c`) that reuse one shared constant set; qualifying weather events are live in the catalog and are reachable through `get_events`; filing, claim, dedupe and a once-keyed Night receipt form one continuous path; crop-insurance indemnity is now reconciled against the shared recovery cap. A CLI/model call can in principle traverse the whole loop.
- **Economic result:** **not established.** No runtime run was performed and the rate/pools are explicitly provisional (`disaster-aid.ts:22`, `:35` — "Provisional … awaiting source calibration"). The source proves structural defects and an unclamped caller surface; it cannot prove a successful, bounded payment.

The central defect is that the aid **kind is a caller-supplied label**: `claim_disaster_aid` takes `kind` from the request and uses it to pick the rate, pool and required documents, while the filing step records no kind and checks no pasture/grazing/loss state. Combined with caller-declared acres and all three document ids accepted from strings, grazing remains a second, caller-selectable copy of feed aid rather than a state-bound pasture-entitlement.

## Severity counts

| Severity | Count |
|---|---|
| Critical | 0 |
| High | 3 |
| Medium | 3 |
| Low | 4 |

## Stage index

| # | Stage | Verdict | Document |
|---|---|---|---|
| 1 | Program identity | Partial | [stage-1-program-identity.md](stage-1-program-identity.md) |
| 2 | Event authority | Partial | [stage-2-event-authority.md](stage-2-event-authority.md) |
| 3 | Evidence | Partial | [stage-3-evidence.md](stage-3-evidence.md) |
| 4 | Lag and dedupe | Partial | [stage-4-lag-and-dedupe.md](stage-4-lag-and-dedupe.md) |
| 5 | Payment and stacking | Partial | [stage-5-payment-and-stacking.md](stage-5-payment-and-stacking.md) |

- Findings and exact fixes: [findings-and-fixes.md](findings-and-fixes.md) (includes the **Resolved since prior audit** subsection)
- Method, symbols and limits: [verification.md](verification.md)

## Top findings

1. **GD-H1 (High)** — `kind` is a caller label selecting the grazing rate, pool and document set; no state evidence binds a claim to grazing.
2. **GD-H2 (High)** — `file_disaster_aid_documents` self-attests `pasture_records`/`loss_evidence` as id strings and checks no pasture, grazing or loss record.
3. **GD-H3 (High)** — claim acres originate from a caller number at filing, bounded only by total farm acreage, never by state pasture acreage.

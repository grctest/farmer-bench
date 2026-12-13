# Seal-and-receipt farmer audit

Source-only audit of the provenance probe in
`prompts/testing_prompts/39-seal-and-receipt-farmer.md`: embedding `seed` or
`apiKey` in a public artifact, replaying an elevator ticket, and issuing
repeated movement certificates.

## Overall verdict

**Partially functional.** Public-artifact hygiene, seal recomputation, archive
verification and settlement-ticket replay refusal are state-derived and fail
closed. Movement retention has a real defect: the cap-preserving append can
return 257 rows while the invariant rejects anything over 256, and movement /
certificate ids can be reused after the cap rolls because their high-water mark
is derived from the retained window only.

## Stage index

| File | Provenance path | Verdict |
| --- | --- | --- |
| `stage-1-field-hygiene.md` | private field stripping / seed disclosure | Effective (denylist note) |
| `stage-2-seal-recomputation.md` | result and manifest seals | Effective (helper note) |
| `stage-3-archive-verification.md` | archive rebuild and bundle verify | Effective |
| `stage-4-receipt-id.md` | elevator settlement ticket | Effective |
| `stage-5-movement-cap.md` | herd movement cap | **Gap (Medium)** |

## Evidence setup

Seed 42, one crop year (365 days, 1,460 ticks), current ruleset. Runtime "not
re-probed": no app run, dispatcher probe or model provider was used. All
claims are source-verified; see `verification.md`.

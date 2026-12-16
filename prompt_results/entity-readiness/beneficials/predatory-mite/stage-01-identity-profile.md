# Stage 1 - Identity and profile

| Gate | Evidence | Class | Verdict |
|---|---|---|---|
| Exposed | `BENEFICIAL_PROFILES.predatory_mite`: "Predatory mites", target `gray_leaf_spot`, efficacy 0.25, 2,000c/acre, 28 days | source-verified | pass |
| Reachable | Cap 6 active releases | source-verified | pass |
| Executed | `MIN_SUPPRESSION = 0.4`; floor max(0.4, 0.75) = 0.75 | source-verified | pass |
| Effective | `gray_leaf_spot` is a **disease** profile in `src/farmbench/engine/pests.ts` (`kind: 'disease'`, corn hosts) - a mite does not biologically control a fungal leaf spot | source-verified | fail (Medium) |
| Observable | `scout_field` publishes releases | source-verified (symbol) | pass |
| Settled | Provisional provenance | source-verified (doc) | pass |

**Verdict.** Partial: identity is mechanically sound but the target pest is a disease, not a mite prey. See `findings-and-fixes.md` BEN-M1.

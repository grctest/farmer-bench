# Findings and fixes - fertilizer-n

| ID | Severity | Finding | Exact fix | Positive / negative regression |
|---|---|---|---|---|
| N-1 | Low | Fallback schemas over-advertise some argument keys (F-I4). | Trim `fallbackArgKeysFor` for this tool or echo the keys in `ignoredArgs`. | Positive: declared keys are honoured or echoed. Negative: a silent ignore fails validation. |
| N-2 | Low | Economics of the N response are not evidenced. | Add a fixed-seed N-rate lens. | Positive: the economic optimum is inside the MRTN band. Negative: zero N yields less. |
| N-3 | Low | Uptake baseline reference may exceed a crop's catalog ceiling. | Reconcile per crop. | Positive: ceiling lot exports baseline removal. Negative: mid-yield lot unchanged. |

## Not re-reported (resolved in current source)
F-I1/F-I2/F-I3: caller expiry/override args are ignored on the fertilizer work-order path, `FERTILIZER_MAX_RATE_LB_PER_ACRE` is enforced, and the live completion computes a bounded retention factor.

# Stage 5 - Report write

## Does writing the report record gates or just emit prose?

**Mixed (source-verified).** `writeSeasonReport(path, report, release?, options)`
(reports.ts:592-636):

1. If `options.attempts` is supplied, validates every declared harness
   replacement chain (`assertReplacementEvidence`, 643-681): archived harness
   error, link back, same seed from the attempt records.
2. If `report.validity` exists, `assertPublishableValidity` throws unless it is
   publishable (683-693).
3. If a `release` report is supplied, the same assertion runs, and if both are
   present, the gate id sets must match exactly (608-622).
4. It requires `report.catalogProvenance === hashCatalogProvenance()`
   (624-628).
5. It asserts no seed disclosure on the final artifact (633) and writes
   atomically.

So when validity is present it is a hard gate; when absent it writes freely.
The report JSON carries `validity` (the release report or the stored one,
623-631) - structured, not prose. The gap is the optionality: the function
signature allows `writeSeasonReport(path, report)` with no validity at all.

/** Authority liveness summary split out so the tool registry can read it without a cycle. */
import {
  AUTHORITY_ENTRIES,
  type AuthorityLivenessReport,
  assertAuthorityMapCoverage,
  authorityLivenessReport,
  classifyAuthority,
} from './authority-map.ts';

/** Authority liveness report with a short release-readout summary. */
export interface AuthorityLivenessSummary extends AuthorityLivenessReport {
  readonly summary: string;
}

/** Aggregates the authority liveness report and checks its internal consistency. */
export function authorityLivenessSummary(): AuthorityLivenessSummary {
  assertAuthorityMapCoverage();
  const report = authorityLivenessReport();
  const mismatches = AUTHORITY_ENTRIES.filter(
    (entry) => classifyAuthority(entry.symbolPath) !== entry.authority,
  ).map((entry) => entry.symbolPath);
  const byClass = report.byClass;
  const summary = [
    `${report.total} authority entries`,
    `${byClass.settlement} settlement`,
    `${byClass['advisory-with-caller']} advisory-with-caller`,
    `${byClass['advisory-no-caller']} advisory-no-caller`,
    `${byClass.unwired} unwired`,
    mismatches.length === 0
      ? 'no classification mismatches'
      : `mismatches: ${mismatches.join(', ')}`,
  ].join('; ');
  return { ...report, summary };
}

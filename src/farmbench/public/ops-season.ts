/** Generated operational public facet: season. */
// @lat: [[api-barrels#API barrels#Operations facets#Configuration and versioning]]
export {
  runHumanBaselineCli,
  runSeasonCli,
} from '../season/cli.ts';
export type {
  CurriculumGrade,
  CurriculumObjective,
  CurriculumObjectiveContext,
  CurriculumObjectiveResult,
  CurriculumScenario,
  HumanBaselineRecord,
  HumanBaselineReport,
  HumanCohort,
  HumanCohortSummary,
  HumanVsModelComparisonView,
  ModelCohortSummary,
  ModelScenarioComparisonRow,
  ScenarioHumanVsModelComparison,
} from '../season/human-baseline.ts';
export {
  appendHumanBaselineRecord,
  buildHumanBaselineReport,
  buildHumanVsModelComparisonView,
  CURRICULUM_SCENARIOS,
  createHumanBaselineRecord,
  findCurriculumScenario,
  HUMAN_COHORTS,
  humanBaselineRecordsPath,
  humanBaselineReportPath,
  modelRowsExclusionBasis,
  modelScenarioRowFromResultRecord,
  readHumanBaselineRecords,
  runCurriculumAttempt,
  writeHumanBaselineRecords,
  writeHumanBaselineReport,
} from '../season/human-baseline.ts';
export type {
  SeasonAttemptStatus,
  SeasonClosureSummary,
  SeasonFailureClass,
  SeasonModelAttempt,
  SeasonSeedSet,
} from '../season/manager.ts';
export {
  archiveSeasonAttempt,
  assertCommonSeasonSeedSet,
  assertSeasonCloseable,
  commitSeasonSeedSet,
  completeSeasonAttempt,
  failSeasonAttempt,
  planSeasonAttempts,
  replaceHarnessFailedAttempt,
  SEASON_HORIZON_DAYS,
  startSeasonAttempt,
} from '../season/manager.ts';
export type { SeasonManifestBundle } from '../season/manifests.ts';
export {
  createSeasonManifestBundle,
  readSeasonManifest,
  seasonManifestPath,
  writeSeasonManifest,
} from '../season/manifests.ts';
export type {
  AttemptManifest,
  ModelCostReport,
  OrchestrationOptions,
  OrchestrationResult,
} from '../season/orchestration.ts';
export {
  buildModelCostReports,
  orchestrateSeason,
} from '../season/orchestration.ts';
export type {
  SeasonReport,
  SeasonReportOptions,
  SeasonReportTotals,
} from '../season/reports.ts';
export {
  buildSeasonLeaderboard,
  buildSeasonReport,
  manifestsToResultRecords,
  writeSeasonReport,
} from '../season/reports.ts';

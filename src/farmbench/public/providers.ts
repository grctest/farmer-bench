/** Generated public API facet: providers. */
// @lat: [[api-barrels#API barrels#Domain barrels#Persistence and providers]]
export type { ProviderModelsReport } from '../providers/cli.ts';
export { collectProviderModels, runModelsCli } from '../providers/cli.ts';
export { MockProvider } from '../providers/mock.ts';
export type {
  OllamaClient,
  OllamaProviderOptions,
} from '../providers/ollama.ts';
export { OllamaProvider } from '../providers/ollama.ts';
export type {
  OpencodeHttp,
  OpencodeHttpRequest,
  OpencodeHttpResponse,
  OpencodeProviderOptions,
} from '../providers/opencode.ts';
export {
  OPENCODE_DEFAULT_BASE_URL,
  OpencodeProvider,
} from '../providers/opencode.ts';
export type {
  OpenRouterClient,
  OpenRouterProviderOptions,
} from '../providers/openrouter.ts';
export { OpenRouterProvider } from '../providers/openrouter.ts';
export type {
  ProviderPreflightOptions,
  ProviderPreflightResult,
} from '../providers/preflight.ts';
export {
  checkProvider,
  preflightProvider,
  providerPreflight,
} from '../providers/preflight.ts';
export type {
  ScriptedProviderOptions,
  ScriptedStep,
  ScriptedToolCall,
  ScriptedTurn,
} from '../providers/scripted.ts';
export { ScriptedProvider } from '../providers/scripted.ts';
export type {
  DayOutcome,
  PromptBuildOptions,
  PromptParityReport,
  PromptWindow,
  ProviderAttemptEvent,
  ProviderAttemptObserver,
  ProviderDayOptions,
  ProviderDayResult,
  ProviderTelemetry,
  ProviderTelemetryStore,
  TranscriptEntry,
} from '../providers/session.ts';
export {
  buildDayPrompt,
  CHARS_PER_TOKEN,
  comparePromptParity,
  discoverObservationChars,
  PROMPT_TEMPLATE_HASH,
  PROMPT_TEMPLATE_VERSION,
  parseToolCallsFromText,
  providerToolsForSession,
  runProviderDay,
} from '../providers/session.ts';
export type {
  ProviderAdapter,
  ProviderErrorCode,
  ProviderId,
  ProviderMessage,
  ProviderModel,
  ProviderPreflight,
  ProviderRequest,
  ProviderResponse,
  ProviderTool,
  ProviderToolCall,
  ProviderUsage,
} from '../providers/types.ts';
export {
  classifyProviderError,
  PROVIDER_IDS,
  ProviderError,
  promptFingerprint,
  redactProviderText,
  requestFingerprint,
  splitUsage,
  usageFromTotal,
} from '../providers/types.ts';

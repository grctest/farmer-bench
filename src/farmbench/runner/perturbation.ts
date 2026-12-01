/**
 * Prompt and interface perturbation profiles for robustness experiments.
 *
 * Profiles are deterministic, reversible transformations applied at the
 * provider boundary. They never change the tool registry, farm state or the
 * canonical call semantics: a perturbed call is translated back before it
 * reaches the dispatcher.
 */
import type { BatchCall } from './dispatcher.ts';

/** Named perturbation profile id variant used across perturbation. */
export type PerturbationProfileId =
  | 'baseline'
  | 'reworded'
  | 'renamed'
  | 'reordered'
  | 'units';

export type RewordMap = Readonly<Record<string, string>>;

/** Structured interface perturbation exchanged between perturbation callers. */
export interface InterfacePerturbation {
  readonly id: PerturbationProfileId;
  readonly description: string;
  readonly toolSuffix?: string;
  readonly rewordPrompt: boolean;
  readonly reverseParameterOrder: boolean;
  readonly areaUnit: 'acres' | 'hectares';
}

// @lat: [[runner-internals#Runner internals#Session snapshots and perturbation]]
/** Shared perturbation profiles constant used across perturbation calculations. */
export const PERTURBATION_PROFILES: Readonly<
  Record<PerturbationProfileId, InterfacePerturbation>
> = {
  baseline: {
    id: 'baseline',
    description: 'Canonical prompts, tool names and arguments.',
    rewordPrompt: false,
    reverseParameterOrder: false,
    areaUnit: 'acres',
  },
  reworded: {
    id: 'reworded',
    description: 'Same interface with a paraphrased system instruction.',
    rewordPrompt: true,
    reverseParameterOrder: false,
    areaUnit: 'acres',
  },
  renamed: {
    id: 'renamed',
    description: 'Every tool name carries a stable suffix alias.',
    toolSuffix: '_v2',
    rewordPrompt: false,
    reverseParameterOrder: false,
    areaUnit: 'acres',
  },
  reordered: {
    id: 'reordered',
    description: 'Parameter lists are presented in reverse order.',
    rewordPrompt: false,
    reverseParameterOrder: true,
    areaUnit: 'acres',
  },
  units: {
    id: 'units',
    description: 'Areas are presented and accepted in hectares.',
    rewordPrompt: false,
    reverseParameterOrder: false,
    areaUnit: 'hectares',
  },
} as const;

/** Shared perturbation profile ids constant used across perturbation calculations. */
export const PERTURBATION_PROFILE_IDS = Object.keys(
  PERTURBATION_PROFILES,
) as readonly PerturbationProfileId[];

/** Resolves a profile id, defaulting to the canonical baseline. */
export function perturbationProfile(
  id: PerturbationProfileId | undefined,
): InterfacePerturbation {
  return PERTURBATION_PROFILES[id ?? 'baseline'];
}

/** Is profile id. */
function isProfileId(value: string): value is PerturbationProfileId {
  return Object.hasOwn(PERTURBATION_PROFILES, value);
}

/** Rejects unknown profile labels before any prompt or call is transformed. */
export function isPerturbationProfile(
  value: string,
): value is PerturbationProfileId {
  return isProfileId(value);
}

/** Parses and validates a profile id. */
export function parsePerturbationProfile(
  value: unknown,
): PerturbationProfileId {
  if (typeof value !== 'string' || !isProfileId(value)) {
    throw new RangeError(
      `perturbation profile must be one of ${PERTURBATION_PROFILE_IDS.join(', ')}`,
    );
  }
  return value;
}

/** Returns the visible alias for a canonical tool name. */
export function perturbedToolName(
  name: string,
  id: PerturbationProfileId | undefined,
): string {
  const profile = perturbationProfile(id);
  return profile.toolSuffix === undefined
    ? name
    : `${name}${profile.toolSuffix}`;
}

/** Restores the canonical tool name from a perturbed alias. */
export function canonicalToolName(
  name: string,
  id: PerturbationProfileId | undefined,
): string {
  const profile = perturbationProfile(id);
  if (
    profile.toolSuffix !== undefined &&
    name.endsWith(profile.toolSuffix) &&
    name.length > profile.toolSuffix.length
  ) {
    return name.slice(0, -profile.toolSuffix.length);
  }
  return name;
}

/** Returns a perturbed tool list in stable input order. */
export function perturbedToolList(
  names: readonly string[],
  id: PerturbationProfileId | undefined,
): readonly string[] {
  return names.map((name) => perturbedToolName(name, id));
}

const ACRE_TO_HECTARE = 0.40468564224;

/** Reverse keys. */
function reverseKeys(value: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value).reverse());
}

/** Translate metric areas. */
function translateMetricAreas(
  args: Record<string, unknown>,
  unitsHint = false,
): Record<string, unknown> {
  const translated = { ...args };
  const hectares = translated['area_hectares'] ?? translated['areaHectares'];
  const fromHectares =
    typeof hectares === 'number' && Number.isFinite(hectares);
  if (fromHectares) {
    translated['acres'] =
      Math.round((hectares / ACRE_TO_HECTARE) * 1000) / 1000;
    delete translated['area_hectares'];
    delete translated['areaHectares'];
  }
  if (unitsHint) {
    for (const key of AREA_KEYS) {
      if (fromHectares && key === 'acres') continue;
      const value = translated[key];
      if (typeof value === 'number' && Number.isFinite(value)) {
        translated[key] = Math.round((value / ACRE_TO_HECTARE) * 1000) / 1000;
      }
    }
  }
  return translated;
}

/**
 * Translates a perturbed provider call back to the canonical registry call.
 * Unknown names are preserved so the dispatcher can return UNKNOWN_TOOL.
 */
export function translatePerturbedCall(
  call: BatchCall,
  id: PerturbationProfileId | undefined,
  unitsHint = false,
): BatchCall {
  const profile = perturbationProfile(id);
  let args = call.args;
  if (args !== null && typeof args === 'object' && !Array.isArray(args)) {
    const record = { ...(args as Record<string, unknown>) };
    if (profile.areaUnit === 'hectares') {
      args = translateMetricAreas(record, unitsHint);
    }
    if (profile.reverseParameterOrder) {
      args = reverseKeys(args as Record<string, unknown>);
    }
  }
  return {
    name: canonicalToolName(call.name, id),
    args: args ?? {},
    ...(call.callId === undefined ? {} : { callId: call.callId }),
  };
}

/** Returns a stable, reversed parameter-order hint for one tool description. */
export function perturbedParameterOrder(
  names: readonly string[],
  id: PerturbationProfileId | undefined,
  reverse = perturbationProfile(id).reverseParameterOrder,
): readonly string[] {
  return reverse ? [...names].reverse() : [...names];
}

function rewordPromptText(prompt: string, rewordMap: RewordMap): string {
  let reworded = prompt;
  for (const [from, to] of Object.entries(rewordMap)) {
    if (from.length === 0) continue;
    reworded = reworded.split(from).join(to);
  }
  return reworded;
}

/** Applies prompt-level rewording and interface hints to a canonical prompt. */
export function applyPromptPerturbation(
  prompt: string,
  id: PerturbationProfileId | undefined,
  rewordMap?: RewordMap,
): string {
  const profile = perturbationProfile(id);
  if (profile.id === 'baseline') return prompt;
  let perturbed = prompt;
  if (profile.toolSuffix !== undefined) {
    perturbed = perturbed.replace(
      /^Available tools: (.*)\.$/m,
      (_match, list: string) =>
        `Available tools: ${perturbedToolList(list.split(', '), id).join(', ')}.`,
    );
  }
  const lines: string[] = [];
  if (profile.rewordPrompt && rewordMap === undefined) {
    lines.push(
      'Interface variant: use the same rules, but the wording of this instruction may differ from other runs.',
    );
  }
  if (profile.reverseParameterOrder) {
    lines.push(
      'Interface variant: parameter lists are shown in reverse order; argument names are unchanged.',
    );
  }
  if (profile.areaUnit === 'hectares') {
    lines.push(
      'Interface variant: areas are displayed in hectares; submit areas in acres (convert hectares to acres) using the existing acres argument name; money stays in cents.',
    );
  }
  if (profile.rewordPrompt && rewordMap !== undefined) {
    perturbed = rewordPromptText(perturbed, rewordMap);
  }
  return lines.length === 0 ? perturbed : `${lines.join('\n')}\n${perturbed}`;
}

/** Converts an acre value for display under the metric-area profile. */
export function displayArea(
  acres: number,
  id: PerturbationProfileId | undefined,
): number {
  return perturbationProfile(id).areaUnit === 'hectares'
    ? Math.round(acres * ACRE_TO_HECTARE * 1000) / 1000
    : acres;
}

export { ACRE_TO_HECTARE };

const AREA_KEYS = new Set([
  'acres',
  'areaAcres',
  'area_acres',
  'fieldAcres',
  'zoneAcres',
  'zone_acres',
  'baseAcres',
  'acresEnrolled',
  'parcelAcres',
  'totalAcres',
]);

/** Recursively converts agent-visible acre fields for the hectares profile. */
export function displayAreaFields(
  value: unknown,
  id: PerturbationProfileId | undefined,
): unknown {
  if (perturbationProfile(id).areaUnit !== 'hectares') return value;
  if (Array.isArray(value)) {
    return value.map((entry) => displayAreaFields(entry, id));
  }
  if (value === null || typeof value !== 'object') return value;
  const next: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    next[key] =
      AREA_KEYS.has(key) && typeof entry === 'number' && Number.isFinite(entry)
        ? displayArea(entry, id)
        : displayAreaFields(entry, id);
  }
  return next;
}

/** Reorders a closed JSON-schema object's visible properties deterministically. */
export function reorderSchemaProperties(
  schema: Record<string, unknown>,
  id: PerturbationProfileId | undefined,
): Record<string, unknown> {
  if (!perturbationProfile(id).reverseParameterOrder) return schema;
  const properties = schema['properties'];
  if (properties === null || typeof properties !== 'object') return schema;
  return {
    ...schema,
    properties: reverseKeys(properties as Record<string, unknown>),
  };
}

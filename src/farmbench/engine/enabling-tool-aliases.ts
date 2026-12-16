// @lat: [[tools#Agent tools#Tool contracts and perception]]
export const ENABLING_TOOL_NAME_ALIASES: Readonly<Record<string, string>> =
  Object.freeze({
    get_apiary_status: 'get_apiary_quality',
    hold_flowers: 'hold_produce',
  });

export function resolveEnablingTool(name: string): string {
  return ENABLING_TOOL_NAME_ALIASES[name] ?? name;
}

export interface EnablingToolCoverageReport {
  readonly total: number;
  readonly resolved: number;
  readonly unresolved: readonly string[];
}

export function enablingToolCoverageReport(
  hintNames: readonly string[],
  isRegistered: (name: string) => boolean = () => true,
): EnablingToolCoverageReport {
  const unresolved: string[] = [];
  let resolved = 0;
  for (const name of hintNames) {
    if (isRegistered(resolveEnablingTool(name))) {
      resolved += 1;
    } else {
      unresolved.push(name);
    }
  }
  return { total: hintNames.length, resolved, unresolved };
}

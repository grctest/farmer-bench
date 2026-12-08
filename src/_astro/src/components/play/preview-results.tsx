import type { PreviewResult } from '@/api/types.ts';
import { Badge } from '@/components/ui/badge';
import { money } from '@/lib/format';

function formatDetail(key: string, value: string | number | boolean): string {
  if (typeof value === 'number' && key.toLowerCase().endsWith('cents')) {
    return money(value);
  }
  return String(value);
}

export function PreviewResults({
  results,
}: {
  results: readonly PreviewResult[];
}) {
  if (results.length === 0) return null;
  return (
    <ul className="space-y-1 text-sm">
      {results.map((result, index) => (
        <li
          key={`${result.name}-${index}`}
          className="rounded border p-2 text-xs"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={result.ok ? 'secondary' : 'destructive'}>
              {result.code}
            </Badge>
            <span className="font-mono">{result.name}</span>
            {result.stateChanged ? (
              <Badge variant="outline">state changes</Badge>
            ) : null}
          </div>
          {result.changedSections.length === 0 ? null : (
            <p className="mt-1 text-muted-foreground">
              Sections: {result.changedSections.join(', ')}
            </p>
          )}
          {result.message === undefined ? null : (
            <p className="mt-1">{result.message}</p>
          )}
          {result.details === undefined ? null : (
            <dl className="mt-1 grid grid-cols-2 gap-x-3">
              {Object.entries(result.details).map(([key, value]) => (
                <div key={key} className="contents">
                  <dt className="text-muted-foreground">{key}</dt>
                  <dd className="text-right tabular-nums">
                    {formatDetail(key, value)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </li>
      ))}
    </ul>
  );
}

import type { PreviewResult } from '@/api/types.ts';
import { PreviewTicket } from '@/components/play/preview-ticket';

// @lat: [[operator-dashboard#Web client#Components#Preview Results]]
export function PreviewResults({
  results,
}: {
  results: readonly PreviewResult[];
}) {
  if (results.length === 0) return null;
  return (
    <ul className="space-y-1 text-sm">
      {results.map((result, index) => (
        <li key={`${result.name}-${index}`}>
          <PreviewTicket result={result} />
        </li>
      ))}
    </ul>
  );
}

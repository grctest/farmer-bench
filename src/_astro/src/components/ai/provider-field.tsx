import type { ReactElement } from 'react';
import { buttonVariants } from '@/components/ui/button';

// @lat: [[web-client#Web client#Components#Provider Select Field]]
/** Provider choices, disabling live providers without configured credentials. */
function ProviderOptions({
  unavailable,
}: {
  readonly unavailable: (value: string) => boolean;
}): ReactElement {
  return (
    <>
      <option value="openrouter" disabled={unavailable('openrouter')}>
        openrouter{unavailable('openrouter') ? ' (not configured)' : ''}
      </option>
      <option value="opencode" disabled={unavailable('opencode')}>
        opencode{unavailable('opencode') ? ' (not configured)' : ''}
      </option>
      <option value="ollama">ollama</option>
    </>
  );
}

/** Provider selector plus a shortcut to manage credentials in Settings. */
export function ProviderField({
  provider,
  onChange,
  unavailable,
}: {
  readonly provider: string;
  readonly onChange: (provider: string) => void;
  readonly unavailable: (value: string) => boolean;
}): ReactElement {
  return (
    <>
      <label className="block text-sm">
        <span className="mb-1 block text-muted-foreground">Provider</span>
        <select
          className="w-full rounded border bg-background px-2 py-1"
          value={provider}
          onChange={(event) => onChange(event.target.value)}
        >
          <ProviderOptions unavailable={unavailable} />
        </select>
      </label>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">
          {provider === 'ollama'
            ? 'Ollama runs locally and needs no key; set its address in Settings.'
            : unavailable(provider)
              ? 'No credentials for this provider.'
              : 'Provider credentials are managed in Settings.'}
        </span>
        <a
          className={buttonVariants({ variant: 'outline', size: 'xs' })}
          href="/settings"
        >
          {provider === 'ollama' ? 'Configure Ollama' : 'Manage keys'}
        </a>
      </div>
    </>
  );
}

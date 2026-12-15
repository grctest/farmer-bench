import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Cherry orchard - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Shop > Perennials cherry profile; a Cherry
 * block card with a five-year timeline; prune/thin alerts; Holdings NAV card;
 * an inbox note at each orchard anniversary.
 *
 * Analysis (Partially supported): the Perennial desk can show a cherry block's
 * age, acres, crop load against the 68% target, bearing state, care buttons and
 * any NAV field a record carries, but the five-year wait is a hardcoded year-4
 * tooltip, the 1,000-hour chill requirement is not published, NAV and resale
 * are a single ambiguous line at best, and the five-year timeline and
 * anniversary notes exist only as prose in the prompt.
 */
const prompt = loadPrompt('plan-prompt/perennial-04-cherry-orchard.md');

/** Open the Perennials desk, the office surface for every cherry block. */
async function perennialDesk(page: Page): Promise<Locator> {
  await startFarm(page);
  await openOffice(page, 'Perennials');
  const office = page.getByRole('dialog', { name: 'Farm office' });
  await expect(
    office.getByRole('heading', { name: 'Perennial desk' }),
  ).toBeVisible();
  return office;
}

/** Open the establish dialog from the desk's quick actions. */
async function establishDialog(page: Page): Promise<Locator> {
  const office = await perennialDesk(page);
  await office
    .getByRole('button', { name: 'Establish perennial block' })
    .first()
    .click();
  const action = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('button', { name: 'Review' }) });
  await expect(action.getByRole('button', { name: 'Review' })).toBeVisible();
  return action;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can establish and manage a cherry block without reading JSON or a tool name.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByText(/Perennial blocks: \d+/)).toBeVisible();
    await expect(
      office.getByText(
        'No perennial block reported. Establish one to start an orchard, vineyard or strawberry stand.',
      ),
    ).toBeVisible();
    await office
      .getByRole('button', { name: 'Establish perennial block' })
      .first()
      .click();
    const action = page
      .getByRole('dialog')
      .filter({ has: page.getByRole('button', { name: 'Review' }) });
    await expect(action.getByText('How this works')).toBeVisible();
  });

  test('Cost, NAV and the five-year wait are shown before commitment.', async ({
    page,
  }) => {
    const action = await establishDialog(page);
    test.fail(
      true,
      'gap: the establish dialog is a generic form of field, crop and training-system inputs - it previews no cost, NAV or five-year bearing wait from the server horizon fields',
    );
    await expect(
      action.getByText(/five years|year 5|years to bearing/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The game never implies a cherry sale inside one 365-day run.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Block hub' })).toBeVisible();
    test.fail(
      true,
      'gap: the five-year wait is described with a four-year sentence - perennial-desk.tsx:633-639 hardcodes year 4 for every block, while bearsWithinHorizon (false for a first-year cherry block) is published and never read',
    );
    await expect(
      office.getByText(/no cherry sale|within a single 365-day run/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Prune and thin respect windows and once-per-year limits.', async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Window alerts' })).toBeVisible();
    await expect(
      office.getByText('No prune, thin or harvest windows ahead.'),
    ).toBeVisible();
    test.fail(
      true,
      'gap: Prune and Thin carry no window dates or once-per-year status - expectedWindow/nextOpenDay collapse into "A precondition blocked this action" (language.ts:41-42) with no Schedule recovery',
    );
    await expect(
      office.getByText(/dormant window|once a year|once per year/i),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('The biennial effect is explained when it applies.', async ({
    page,
  }) => {
    await perennialDesk(page);
    test.fail(
      true,
      'gap: the biennial swing is silent - 0.10 (perennial-blocks.ts:171) shrinks the year after a heavy one (1504-1509) with no note anywhere, so a light year looks like a bug',
    );
    await expect(page.getByText(/biennial/i)).toBeVisible({ timeout: 2_000 });
  });

  test('Removal shows salvage and clears NAV once.', async ({ page }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Quick actions' })).toBeVisible();
    test.fail(
      true,
      'gap: Remove has no preview pairing book value with what removal pays, and no NAV-clearing receipt - salvage lives only in the status tool (registry/perennial-blocks.ts:637-689)',
    );
    await expect(
      office.getByText(/removal pays|book value/i).first(),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Alerts and history are actionable and durable.', async ({ page }) => {
    const office = await perennialDesk(page);
    await expect(office.getByRole('heading', { name: 'Window alerts' })).toBeVisible();
    test.fail(
      true,
      'gap: window alerts are read-only badges with no enabling action, and no durable block history is shown across seasons',
    );
    await expect(office.getByText(/block history/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test('No raw tool name, block id or field id appears on the block card or dialogs; entities are pickers with labels.', async ({
    page,
  }) => {
    await perennialDesk(page);
    await plainLanguage(page);
    test.fail(
      true,
      'gap: the establish form asks for cropId and trainingSystem with no labelled option set, and the block board prints raw record ids in mono (perennial-desk.tsx:288-294)',
    );
    await expect(
      page.getByRole('combobox', { name: /training/i }),
    ).toBeVisible({ timeout: 2_000 });
  });

  test('Acres and crop load are bounded, unit-labelled and defaulted, and NAV and resale are shown as separate labelled figures.', async ({
    page,
  }) => {
    const action = await establishDialog(page);
    test.fail(
      true,
      'gap: the establish form takes free-text values with no acre bounds or crop-load control, and the block card has one combined "NAV / resale" line only when a record reports it (perennial-plan.ts:297-304)',
    );
    await expect(action.getByText(/resale/i)).toBeVisible({ timeout: 2_000 });
  });

  test('The establish dialog shows cost, cash after, NAV, resale estimate and years to bearing before commitment, and establishing ends in an in-dialog receipt.', async ({
    page,
  }) => {
    const action = await establishDialog(page);
    test.fail(
      true,
      'gap: the establish dialog previews none of cost, cash after, NAV, resale or years to bearing, and its receipt is the generic tool receipt without those lines',
    );
    await expect(action.getByText(/cash after/i)).toBeVisible({
      timeout: 2_000,
    });
  });

  test("The five-year timeline and NAV/resale table stack at 360 px without horizontal overflow, and the timeline's accessible name matches its visible text.", async ({
    page,
  }) => {
    const office = await perennialDesk(page);
    await noOverflow360(page, { dialog: true });
    await expect(office.getByText('Vintage timeline', { exact: true })).toBeVisible();
    await expect(office.getByText('No year or vintage records yet.')).toBeVisible();
    test.fail(
      true,
      'gap: the vintage table has no caption or accessible name, and no five-year timeline or NAV/resale two-column table exists to stack (perennial-desk.tsx:400-448)',
    );
    await expect(
      office.getByRole('table', { name: /five-year|vintage timeline/i }),
    ).toBeVisible({ timeout: 2_000 });
  });
});

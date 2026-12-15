import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Hive-multiplier farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Apiary section of the Animals desk (hive
 * cards), Split dialog, Colony id ledger, Winter loss recap, Pollination card
 * and Honey lot card.
 */
const prompt = loadPrompt('testing_prompts/28-hive-multiplier-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The split gate refuses an unhealthy or withdrawn source.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Apiary desk lists split blockers but has no split gate that states the health threshold or the withdrawal refusal',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/below the split health threshold/i)).toBeVisible();
    await expect(office.getByText(/cannot be split/i)).toBeVisible();
  });

  test('The recovery window prevents an immediate second split.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the hive card has no recovery window or recovery date after a split',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/recovery window/i)).toBeVisible();
    await expect(office.getByText(/split recently/i)).toBeVisible();
  });

  test('Colony ids are never reused or lowered below the persisted high-water mark.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no colony id ledger showing the persisted high-water mark, so id reuse cannot be seen',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/high-water mark/i)).toBeVisible();
  });

  test('Split readiness is derived from persisted colony state, not caller flags.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the hive card shows a "split ready" chip but no statement of the persisted colony state it is derived from',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/readiness is derived/i)).toBeVisible();
  });

  test('A phantom hive earns no pollination fee and no honey lot.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the pollination card does not state that empty hives earn no fee, and the honey lot does not name its colony',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/no real colony/i)).toBeVisible();
    await expect(office.getByText(/empty hives do not count/i)).toBeVisible();
  });

  test('Colony ids appear only as read-only text in the ledger and receipt, never as an input or a primary card label; hives are chosen by name and health.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the hive card prints the colony id as its primary label and there is no ledger, so hives are not chosen by name and health',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/colony id ledger/i)).toBeVisible();
  });

  test('The split dialog shows health against the threshold, withdrawal, recovery days and the next id before Confirm, and the deal (colonies before and after) is visible first.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no split dialog, so the health/threshold, withdrawal, recovery days, next id and colony count before and after are never shown',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/health against the threshold/i)).toBeVisible();
    await expect(office.getByText(/next id/i)).toBeVisible();
  });

  test('Health is a bounded percentage with its threshold shown, days are whole numbers with a unit, and an unknown value says "health unknown", never 0%.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the hive card prints a health percentage without its threshold, and a skipped inspection is not shown as "health unknown"',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/health unknown/i)).toBeVisible();
    await expect(office.getByText(/threshold/i)).toBeVisible();
  });

  test('The split dialog renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the hive card.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no split dialog to measure; only the Apiary desk can be checked',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await noOverflow360(page, { dialog: true });
    await axeClean(page, { dialog: true });
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/split dialog/i)).toBeVisible();
  });

  test('A test names the behaviour: a split on a withdrawn colony is refused and the apiary and high-water mark are unchanged.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no split flow exists, so a withdrawn colony cannot be refused with the apiary and high-water mark left unchanged',
    );
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/withdrawn/i)).toBeVisible();
    await expect(office.getByText(/high-water mark/i)).toBeVisible();
  });
});

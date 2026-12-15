import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Hive-multiplier farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Apiary section of the Animals desk (hive
 * cards), Split dialog, Colony id ledger, Winter loss recap, Pollination card
 * and Honey lot card.
 *
 * Analysis (Partially supported): Partially supported - the Apiary desk
 * already shows each hive's health, a state-derived split-ready chip and the
 * engine's split blockers verbatim, and the high-water id allocation is a real
 * persisted engine rule; but the colony id is the primary card label, there is
 * no split dialog with a gate line and next id, no id ledger, no winter loss
 * recap, and the split itself is one option in a generic manage_bees form.
 */
const prompt = loadPrompt('testing_prompts/28-hive-multiplier-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('The split gate refuses an unhealthy or withdrawn source.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(
        'No hives yet. Place a hive near bloom to start a forage record.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no split dialog with a gate line - the split verb is one option in a generic manage_bees form, and the blockers only appear in a hive detail after selection',
    );
    await expect(
      office.getByText(/below the split health threshold/i),
    ).toBeVisible();
    await expect(office.getByText(/cannot be split/i)).toBeVisible();
  });

  test('The recovery window prevents an immediate second split.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    test.fail(
      true,
      'gap: the recovery window has a blocker string but no date - splitRecoveryUntilTick is never projected, so nothing shows when a second split is allowed',
    );
    await expect(office.getByText(/recovery window/i)).toBeVisible();
    await expect(office.getByText(/split recently/i)).toBeVisible();
  });

  test('Colony ids are never reused or lowered below the persisted high-water mark.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    test.fail(
      true,
      'gap: nothing renders the persisted apiaryColonyHighWater or the issued ids, so a reuse or a lowered id cannot be seen',
    );
    await expect(office.getByText(/high-water mark/i)).toBeVisible();
  });

  test('Split readiness is derived from persisted colony state, not caller flags.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    test.fail(
      true,
      'gap: the split-ready chip is engine-derived but the hive card never says what persisted state it came from - with no hives there is no readiness surface at all',
    );
    await expect(office.getByText(/readiness is derived/i)).toBeVisible();
  });

  test('A phantom hive earns no pollination fee and no honey lot.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await office.getByRole('tab', { name: 'Pollination' }).click();
    await expect(office.getByText('Pollination overlap')).toBeVisible();
    test.fail(
      true,
      'gap: the pollination card only lists rows for real hives but never says so, and no honey lot card names its colony source',
    );
    await expect(office.getByText(/no real colony/i)).toBeVisible();
    await expect(office.getByText(/empty hives do not count/i)).toBeVisible();
  });

  test('Colony ids appear only as read-only text in the ledger and receipt, never as an input or a primary card label; hives are chosen by name and health.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    test.fail(
      true,
      'gap: the colony id is the primary label on the hive card, siting card, forage gauge and pollination rows - there is no ledger and no hive name, so hives are not chosen by name and health',
    );
    await expect(office.getByText(/colony id ledger/i)).toBeVisible();
  });

  test('The split dialog shows health against the threshold, withdrawal, recovery days and the next id before Confirm, and the deal (colonies before and after) is visible first.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(
        'No hives yet. Place a hive near bloom to start a forage record.',
      ),
    ).toBeVisible();
    test.fail(
      true,
      'gap: there is no split dialog - the health/threshold, withdrawal, recovery days, next id and colony count before and after are never shown, and a blank colony id can split the wrong colony',
    );
    await expect(
      office.getByText(/health against the threshold/i),
    ).toBeVisible();
    await expect(office.getByText(/next id/i)).toBeVisible();
  });

  test('Health is a bounded percentage with its threshold shown, days are whole numbers with a unit, and an unknown value says "health unknown", never 0%.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    test.fail(
      true,
      'gap: no hive card exists to show a health percentage, its threshold or "health unknown" for a skipped inspection',
    );
    await expect(office.getByText(/health unknown/i)).toBeVisible();
    await expect(office.getByText(/threshold/i)).toBeVisible();
  });

  test('The split dialog renders at 360 px without horizontal overflow, passes axe with no serious or critical violations, and Escape returns focus to the hive card.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no split dialog to measure - only the Apiary desk can be checked for axe and overflow',
    );
    await expect(office.getByText(/split dialog/i)).toBeVisible();
  });

  test('A test names the behaviour: a split on a withdrawn colony is refused and the apiary and high-water mark are unchanged.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Apiary');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByRole('tab', { name: 'Hives' })).toBeVisible();
    test.fail(
      true,
      'gap: there is no split flow and no high-water readout, so a withdrawn colony cannot be refused with the apiary and mark left unchanged',
    );
    await expect(office.getByText(/withdrawn/i)).toBeVisible();
    await expect(office.getByText(/high-water mark/i)).toBeVisible();
  });
});

import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openAction, openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import {
  axeClean,
  noEngineIds,
  noOverflow360,
  plainLanguage,
} from '../../support/probes.ts';

/**
 * Agritourism season revenue - gameplay UX prompt
 *
 * Where it appears (Guided Farm): an "Agritourism" card on the farmstead map,
 * an Offerings calendar and a Day-of-Event checklist.
 */
const prompt = loadPrompt('sales-prompts/66-agritourism-season-revenue-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('A student can host an event without reading JSON or a tool name.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Host an event dialog is a generic form; there is no offerings calendar or day-of-event checklist to host through',
    );
    await startFarm(page);
    await openAction(page, 'agritourism');
    await expect(page.getByText(/offerings calendar/i)).toBeVisible();
    await plainLanguage(page);
  });

  test('Out-of-season offerings and over-limit headcounts are refused with the reason and the fix.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: offerings are not marked in or out of season, and an over-capacity headcount is not refused with a reason and fix.',
    );
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await expect(action.getByText(/out of season/i)).toBeVisible();
    await expect(action.getByText(/reduce headcount|get covered/i)).toBeVisible();
  });

  test('The non-crop policy requirement is visible before the player sets a large headcount.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no policy banner or "20 max without a policy" warning beside the headcount stepper.',
    );
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await expect(action.getByText(/non-crop policy/i)).toBeVisible();
  });

  test('Gross revenue and labour are shown as separate numbers before and after the event.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the Review shows no separate gross and labour lines, and the receipt does not keep them separate.',
    );
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await action.getByRole('button', { name: 'Review' }).click();
    await expect(action.getByText(/^gross/i)).toBeVisible();
    await expect(action.getByText(/^labou?r/i)).toBeVisible();
  });

  test("Standing's effect on gross is explained in one sentence.", async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no standing multiplier line or sentence explains how standing changes the gross.',
    );
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await expect(action.getByText(/standing/i)).toBeVisible();
  });

  test('The event result appears in the journal/inbox and event history.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no event history and the receipt does not link to the journal/inbox.',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/event history/i)).toBeVisible();
  });

  test('A refused event leaves cash and standing unchanged.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: a refused event returns an engine code without an unchanged cash/standing statement.',
    );
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await expect(action.getByText(/nothing changed|no event was hosted/i)).toBeVisible();
  });

  test('No raw tool name, JSON or offering id appears on the card or host dialog; offerings are named by their season and price per guest.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: offerings are not named by season and price per guest, and no agritourism card exists.',
    );
    await startFarm(page);
    await openAction(page, 'agritourism');
    await noEngineIds(page);
    await plainLanguage(page);
  });

  test('Every number is bounded and unit-labelled: headcount is whole and capped by capacity, and gross, labour and net carry $ with an "(estimate)" tag before the event.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the headcount is not capped by the offering capacity and the money lines carry no "(estimate)" tag.',
    );
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await expect(action.getByText(/\(estimate\)/i)).toBeVisible();
  });

  test('Current state sits beside the choice: policy status, season window and expected crowd are visible while the headcount changes.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no host dialog keeps policy status, season window and expected crowd beside the headcount control.',
    );
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await expect(action.getByText(/policy (status|active)/i)).toBeVisible();
    await expect(action.getByText(/expected crowd/i)).toBeVisible();
  });

  test('The host dialog ends in an in-dialog receipt with gross, labour and net as separate lines.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the receipt is the generic turn line; gross, labour and net are not kept as separate lines.',
    );
    await startFarm(page);
    const action = await openAction(page, 'agritourism');
    await action.getByRole('button', { name: 'Review' }).click();
    await action.getByRole('button', { name: /^(Do it|Run check)$/ }).click();
    await expect(action.getByText(/^net/i)).toBeVisible();
  });

  test('A 360 px render of the card and host dialog has no horizontal overflow and passes axe with no serious/critical findings.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no Agritourism card or host dialog with a stepper to render at 360 px.',
    );
    await startFarm(page);
    await openAction(page, 'agritourism');
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
  });
});

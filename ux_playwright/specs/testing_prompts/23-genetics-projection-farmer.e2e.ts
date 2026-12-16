import type { Locator, Page } from '@playwright/test';
import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import {
  openOffice,
  previewCalls,
  sessionDetail,
  submitTurn,
} from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { axeClean, noOverflow360, plainLanguage } from '../../support/probes.ts';

/**
 * Genetics-projection farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): Animals desk (herd card), Breeding planner
 * (projection), Mating board, Reproduction desk (timed interventions), Herd
 * inventory and the Journal's evidence labels.
 *
 * Analysis (Needs core work): Needs core work - the player can run a weigh
 * session and read the growth curve, and the herd page shows a reproduction
 * timeline, but there is no projection card, no mating board, no
 * projected-versus-actual comparison and no evidence label; the engine's one
 * herd-structure projection is computed in a derived view that no UI reads.
 *
 * Results (prompt_results/testing-readiness/genetics-projection-farmer):
 * source-only audit, runtime not re-probed; projection, curves, intervention
 * and tick authority all PASS; findings F1-F3 low (helper-internal logic).
 */
const prompt = loadPrompt('testing_prompts/23-genetics-projection-farmer.md');

/** The farm office with the Animals desk open. */
async function animalsDesk(page: Page): Promise<Locator> {
  await openOffice(page, 'Animals');
  return page.getByRole('dialog', { name: 'Farm office' });
}

/** The session behind the open farm page, for engine-authority checks. */
function sessionIdOf(page: Page): string {
  const id = new URL(page.url()).searchParams.get('session');
  expect(id, 'the farm page is bound to a session').not.toBeNull();
  return id as string;
}

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('No birth, cull, replacement or death is posted by a projection helper.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    const card = office.getByRole('group', { name: /^Herd / }).first();
    await expect(card).toBeVisible();
    // The persisted head count is what the herd card shows; nothing on the
    // desk offers to project it.
    await expect(card.getByText(/^\d+ head$/).first()).toBeVisible();
    await expect(
      office.getByRole('button', { name: /project/i }),
      'no projection control exists to mutate the herd',
    ).toHaveCount(0);
    // Results layer (stage-projection-advisory, PASS): the only genetics
    // tool is a read-only projection - its preview reports no state change
    // and an extreme cull assumption posts no cash.
    const request = page.request;
    const sessionId = sessionIdOf(page);
    const before = await sessionDetail(request, sessionId);
    const cashBefore = before.context?.finance?.cashCents ?? 0;
    const previews = await previewCalls(request, sessionId, [
      { name: 'get_genetics', args: { cullRate: 0.9 } },
    ]);
    expect(previews.length, 'the genetics read previews').toBeGreaterThan(0);
    for (const preview of previews) {
      expect(
        preview.stateChanged,
        'a planning estimate changes nothing',
      ).toBe(false);
    }
    const read = await submitTurn(request, sessionId, [
      { name: 'get_genetics', args: { cullRate: 0.9 } },
    ]);
    expect(read.ok, `get_genetics is a read: ${read.code}`).toBe(true);
    const after = await sessionDetail(request, sessionId);
    expect(
      after.context?.finance?.cashCents ?? 0,
      'a projection helper posts no cash',
    ).toBe(cashBefore);
    test.fail(
      true,
      'gap: no projection card exists, so the desk never states that a projection creates no animals - the only genetics output is the read-only growth-curve receipt',
    );
    await expect(office.getByText(/no animals are created/i).first()).toBeVisible();
  });

  test('The advisory mortality curve does not overwrite the calibrated growth or survivor authority.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no growth curve or advisory mortality line is drawn anywhere in the herd UI - the growth_curve action returns numbers in a receipt, and survivorsAfterDays/cohortSurvivorProjection are advisory with no live caller, so the separation of the calibrated and advisory curves cannot be inspected',
    );
    await expect(office.getByText(/mortality curve/i).first()).toBeVisible();
  });

  test('Only recorded reproduction interventions change herd composition.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    const card = office.getByRole('group', { name: /^Herd / }).first();
    await expect(card).toBeVisible();
    await expect(card.getByText(/^\d+ head$/).first()).toBeVisible();
    test.fail(
      true,
      'gap: breeding, sync and embryo actions are separate catalog entries with no shared dated record list - no intervention calendar shows a recorded reproduction intervention, its date or its outcome (live births go through advanceHerdGestation; advanceReproduction has no caller)',
    );
    await expect(
      office.getByRole('region', { name: /intervention calendar/i }),
    ).toBeVisible();
  });

  test('Head count and receivable buckets match persisted herd records after a tick.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    // The herd board publishes the persisted totals it aggregates.
    await expect(office.getByText(/Total head \d+/)).toBeVisible();
    await expect(office.getByText(/Herds \d+/)).toBeVisible();
    await expect(
      office.getByRole('group', { name: /^Herd / }).first().getByText(/^\d+ head$/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: the herd board shows head only - there is no herd value and no receivable buckets, so the inventory cannot be reconciled against the persisted records (HerdObservation.genetics is never rendered)',
    );
    await expect(office.getByText(/receivable/i).first()).toBeVisible();
  });

  test('Every claim is labelled source-verified or runtime-probed.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no evidence badge marks a herd number as source-verified or runtime-probed - the crop desk has RiskAuthority chips but herd surfaces carry none',
    );
    await expect(
      office.getByText(/source-verified|runtime-probed/).first(),
    ).toBeVisible();
  });

  test('Every claim is labelled source-verified or runtime-probed. - results: get_genetics labels caller assumptions', async ({
    page,
  }) => {
    await startFarm(page);
    await animalsDesk(page);
    // Results layer (F3, low): the read forwards caller cullRate into
    // replacementTargetForHerd and returns the result as status, unlabelled.
    const result = await submitTurn(page.request, sessionIdOf(page), [
      { name: 'get_genetics', args: { cullRate: 0.9 } },
    ]);
    expect(result.ok, `get_genetics answers: ${result.code}`).toBe(true);
    const details = result.results[0]?.details ?? {};
    expect(
      details['replacementTargetHead'],
      'the replacement target is published',
    ).toBeDefined();
    test.fail(
      true,
      'gap: F3 (low) - get_genetics returns replacementRate/replacementTargetHead/replacementDue without a basis label, so a caller cullRate of 0.9 can be presented as state-derived status',
    );
    expect(details).toMatchObject({
      replacementAssumptions: { cullRate: 0.9, source: 'caller' },
    });
  });

  test('The projection, mating board and inventory show no raw tool name, JSON or herd id; "projection" and "intervention" are explained in plain words.', async ({
    page,
  }) => {
    await startFarm(page);
    await animalsDesk(page);
    await plainLanguage(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: the herd board prints raw herd ids in mono (the herd card group is named "Herd <id>") and neither "projection" nor "intervention" is explained in plain words',
    );
    await expect(
      office.getByRole('group', { name: /Herd .+ · \d+ head/ }),
    ).toBeVisible();
  });

  test('Head counts carry "head", money carries a currency label, the horizon is bounded, and every projected value is labelled an estimate.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(
      office.getByRole('group', { name: /^Herd / }).first().getByText(/^\d+ head$/),
    ).toBeVisible();
    test.fail(
      true,
      'gap: no projection horizon control exists and every projected value is absent - nothing on the herd desk is labelled an estimate; the inventory card also lacks the herd value',
    );
    await expect(office.getByText(/projection horizon/i).first()).toBeVisible();
    await expect(office.getByText(/estimate/i).first()).toBeVisible();
  });

  test('Projected and actual sit side by side with their evidence class (source-verified or runtime-probed).', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no projected-versus-actual compare view exists for a herd, with or without an evidence class; and even the engine projection is wrong after year 1 - F1 merges replacements into the aged youngest cohort instead of opening an age-0 cohort',
    );
    await expect(office.getByText(/projected.*actual|actual.*projected/i)).toBeVisible();
  });

  test('A projection ends in a receipt that says "no state change", and only a recorded intervention changes the inventory.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    test.fail(
      true,
      'gap: no projection action exists to end in a receipt, and no intervention record is shown beside the inventory - only the generic outcome banner can say before = after when the engine returns hashes',
    );
    await expect(office.getByText(/no state change/i).first()).toBeVisible();
  });

  test('At 360 px the comparison has no horizontal overflow, and axe reports no serious or critical violations with the calendar open.', async ({
    page,
  }) => {
    await startFarm(page);
    const office = await animalsDesk(page);
    await expect(office.getByText('Herd board')).toBeVisible();
    // The desk that does exist is clean at phone width and with axe.
    await axeClean(page, { dialog: true });
    await noOverflow360(page, { dialog: true });
    test.fail(
      true,
      'gap: there is no projected/actual comparison and no intervention calendar to open - the criterion names surfaces that do not exist',
    );
    await expect(
      office.getByRole('region', { name: /intervention calendar/i }),
    ).toBeVisible();
  });
});

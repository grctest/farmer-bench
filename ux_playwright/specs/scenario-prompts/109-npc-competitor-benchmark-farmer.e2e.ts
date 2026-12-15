import { expect, sharedChecks, startFarm, test } from '../../support/fixtures.ts';
import { openOffice } from '../../support/flows.ts';
import { loadPrompt } from '../../support/prompts.ts';
import { noEngineIds } from '../../support/probes.ts';

/**
 * NPC-competitor benchmark farmer - gameplay UX prompt
 *
 * Where it appears (Guided Farm): a Neighbour board on the farmstead map with
 * competitor cards, a shared-capacity strip, a rank card labelled "relative,
 * unofficial", and a route-around suggestion; contention chips on elevator
 * and contractor forms; journal lines when a slot is taken.
 */
const prompt = loadPrompt('scenario-prompts/109-npc-competitor-benchmark-farmer.md');

test.describe(prompt.title, () => {
  // The criteria almost every prompt repeats, written once.
  sharedChecks();

  // Prompt-specific criteria, verbatim from the prompt.
  test('Competitors are labelled scripted and expose no private farm state.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: competitor records are listed with standing and NAV, but nothing labels them "scripted" and there is no statement that no private farm state is exposed',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/scripted/i)).toBeVisible();
  });

  test('Relative rank is labelled unofficial and is absent from the official board.', async ({
    page,
  }) => {
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(
      office.getByText(/Neighbour standings \(unofficial\)/),
    ).toBeVisible();
    await expect(
      office.getByText(/never part of the official score/i),
    ).toBeVisible();
  });

  test('A contended slot shows who holds it and a documented alternative.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no contention chip on the elevator or contractor forms naming the holder, and no route-around drawer with alternatives',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/held by NPC farms/i)).toBeVisible();
  });

  test('Arena state is deterministic under replay and resets for a new season.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no arena view or season reset control in the UI, so replay determinism and a new-season reset cannot be observed',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/new season/i)).toBeVisible();
  });

  test('If contractor contention is published but not applied, the UI says so instead of implying a wait.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: contractor contention is not published on the neighbour board at all, and no "advisory" label distinguishes published from applied capacity',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/advisory/i)).toBeVisible();
  });

  test('No tool name, JSON or competitor id on the arena; competitors are named with a "scripted" label.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: competitor rows fall back to raw record ids and carry no "scripted" label; there is no arena surface',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    await noEngineIds(page);
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/scripted/i)).toBeVisible();
  });

  test('Every number is bounded and unit-labelled: load within truck and stored bushels, slots, hours and dollars, with tabular figures.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: there is no booking form to bound a load against truck and stored bushels; the board only lists standing and NAV',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/bushels/i)).toBeVisible();
  });

  test('The deal is visible before commitment: slots left, holders, wait, cost and alternatives before booking.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the booking preview with slots left, holders, wait, cost and alternatives does not exist',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/slots left/i)).toBeVisible();
  });

  test('The booking ends in-dialog with the slot or queue position and the rank change labelled unofficial.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: no booking receipt shows a slot or queue position with an unofficial rank change',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/queue position/i)).toBeVisible();
  });

  test('360 px has no horizontal overflow and axe is clean; a test names that the relative rank never enters the official board.', async ({
    page,
  }) => {
    test.fail(
      true,
      'gap: the arena and its booking dialog do not exist, and the official board is not rendered in the UI, so the relative-rank separation cannot be named there',
    );
    await startFarm(page);
    await openOffice(page, 'Neighbours');
    const office = page.getByRole('dialog', { name: 'Farm office' });
    await expect(office.getByText(/official board/i)).toBeVisible();
  });
});

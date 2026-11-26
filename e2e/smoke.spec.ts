import { expect, test } from '@playwright/test';

test('home → setup → local game → stone → pass → hint', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('MODERN GO ARENA').first()).toBeVisible();

  await page.getByRole('button', { name: /Lawan Manusia/ }).click();
  await expect(page.getByText('Pengaturan Pertandingan')).toBeVisible();
  await page.getByRole('button', { name: /Mulai Pertandingan/ }).click();

  await expect(page.getByText('Riwayat Langkah')).toBeVisible();
  await page.locator('circle[role="button"][aria-label="C3"]').click();
  await expect(page.getByText('C3', { exact: true })).toBeVisible();

  await page.getByRole('button', { name: /Pass/ }).click();
  await expect(page.getByRole('button', { name: /PASS/ })).toBeVisible();

  await page.getByRole('button', { name: '✦ Petunjuk' }).first().click();
  await page.getByRole('button', { name: '✦ Petunjuk' }).last().click();
  await expect(page.locator('ol li').first()).toBeVisible();
});

test('training lesson renders interactive board', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Training Academy/ }).click();
  await expect(page.getByRole('heading', { name: 'Pengenalan Papan' })).toBeVisible();
  await page.locator('circle[role="button"][aria-label="A9"]').click();
  await expect(page.getByText(/Materi Selesai|Belum tepat/)).toBeVisible();
});

test('IFP classroom screen shows large controls', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Lawan Manusia/ }).click();
  await page.getByRole('button', { name: /Classroom Mode/ }).click();
  await page.getByRole('button', { name: /Mulai Pertandingan/ }).click();
  await expect(page.getByRole('button', { name: /Kunci Giliran/ })).toBeVisible();
  await expect(page.locator('svg[aria-label="Papan IFP besar"]')).toBeVisible();
});

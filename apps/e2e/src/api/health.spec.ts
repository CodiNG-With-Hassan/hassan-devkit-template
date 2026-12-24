import { expect, test } from '@playwright/test';

test('the API is up and answers an unknown route with an error code', async ({
  request,
}) => {
  const health = await request.get('/api/health');
  expect(health.status()).toBe(200);
  expect(await health.json()).toEqual({ status: 'ok' });

  const unknown = await request.get('/api/no-such-route');
  expect(unknown.status()).toBe(404);
  expect(await unknown.json()).toMatchObject({
    statusCode: 404,
    code: 'NOT_FOUND',
  });
});

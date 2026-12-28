import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import test from 'node:test'

const cli = new URL('./cms.mjs', import.meta.url).href

function run(args, expectedFields) {
  const source = `
    import assert from 'node:assert/strict';
    process.argv = ['node', 'cms.mjs', ...${JSON.stringify(args)}];
    globalThis.fetch = async (url, options) => {
      assert.equal(url, 'https://api.contentful.com/spaces/test-space/environments/dev/entries');
      assert.equal(options.method, 'POST');
      assert.equal(options.headers['X-Contentful-Content-Type'], 'qualifications');
      assert.deepEqual(JSON.parse(options.body), { fields: ${JSON.stringify(expectedFields ?? null)} });
      return { ok: true, status: 201, json: async () => ({ sys: { id: 'new-skill' } }) };
    };
    await import(${JSON.stringify(cli)});
  `
  const result = spawnSync(process.execPath, ['--input-type=module', '-e', source], {
    encoding: 'utf8',
    env: { VITE_CONTENTFUL_SPACE_ID: 'test-space', CMA_CONTENTFUL_TOKEN: 'test-token' },
  })
  if (result.error) throw result.error
  return result
}

test('creates an independent draft skill with the supplied rating in dev', () => {
  const result = run(['create-qualification', ' React ', '--rating', '3', '--env', 'dev'], {
    name: { 'en-US': 'React' }, rating: { 'en-US': 3 },
  })
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /created qualification new-skill "React" \(draft\)/)
})

test('does not invent a rating when none is supplied', () => {
  const result = run(['create-qualification', 'React', '--env', 'dev'], {
    name: { 'en-US': 'React' },
  })
  assert.equal(result.status, 0, result.stderr)
})

test('rejects missing names and invalid ratings before making a request', () => {
  for (const args of [
    [], [' '], ['React', '--rating'],
    ...['0', '6', '2.5', 'abc'].map(rating => ['React', '--rating', rating]),
  ]) {
    const result = run(['create-qualification', ...args, '--env', 'dev'])
    assert.equal(result.status, 1)
    assert.match(result.stderr, /A qualification name is required|Rating must be an integer from 1 to 5/)
    assert.doesNotMatch(result.stderr, /AssertionError/)
  }
})

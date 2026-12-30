import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cp, glob, mkdtempDisposable, readFile, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { promisify } from 'node:util'

const run = promisify(execFile)

test('prepare stages reproducible CLI bytes and protects the versioned pair', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'mobile-distribution-'))
  const cwd = temp.path
  const env = { ...process.env, HOME: cwd, XDG_CACHE_HOME: cwd }
  await symlink(resolve('node_modules'), join(cwd, 'node_modules'), 'dir')
  for await (const path of glob(['package.json', 'catalog', 'scripts'])) {
    await cp(path, join(cwd, path), { recursive: true })
  }
  const npm = script => run('npm', ['run', '--silent', script], { cwd, env })
  const { stdout } = await npm('catalog:build')
  const catalog = JSON.parse(stdout)
  assert.equal(catalog.catalogId, 'mobile')
  assert.deepEqual(catalog.requires, ['official'])
  const digest = createHash('sha256').update(stdout).digest('hex')
  const file = join(cwd, 'dist/pages/v0.1.0/catalog.json')
  const checksum = `${file}.sha256`
  const readPair = () => Promise.all([readFile(file, 'utf8'), readFile(checksum, 'utf8')])
  const expected = [stdout, `${digest}  catalog.json\n`]
  for (let i = 0; i < 2; i++) {
    assert.deepEqual(await npm('catalog:prepare'), { stdout: '', stderr: '' })
    assert.deepEqual(await readPair(), expected)
  }
  for (const [index, path] of [file, checksum].entries()) {
    await writeFile(path, 'conflict')
    await assert.rejects(npm('catalog:prepare'), {
      code: 1, stdout: '', stderr: `Conflicting artifact: ${path}\n`,
    })
    assert.deepEqual(await readPair(), expected.with(index, 'conflict'))
    await writeFile(path, expected[index])
  }
})

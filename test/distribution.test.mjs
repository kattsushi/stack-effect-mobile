import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { createHash } from 'node:crypto'
import { cp, glob, mkdtempDisposable, readFile, stat, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { promisify } from 'node:util'

const run = promisify(execFile)
const valid = { catalogId: 'mobile', requires: ['official'] }

async function fixture(cwd, catalog, { vary = false, preload = '' } = {}) {
  await cp('scripts/prepare-catalog.mjs', join(cwd, 'prepare.mjs'))
  await writeFile(join(cwd, 'package.json'), JSON.stringify({ scripts: {
    'catalog:prepare': preload ? 'node --import ./fault.mjs prepare.mjs' : 'node prepare.mjs',
    'catalog:build': 'node build.mjs',
  } }))
  if (preload) await writeFile(join(cwd, 'fault.mjs'), preload)
  await writeFile(join(cwd, 'build.mjs'), `
    import { existsSync, writeFileSync } from 'node:fs'
    const suffix = ${vary} && existsSync('built') ? ' ' : ''
    writeFileSync('built', '')
    console.log(JSON.stringify(${JSON.stringify(catalog)}) + suffix)
  `)
  const env = { ...process.env, HOME: cwd, XDG_CACHE_HOME: cwd }
  return run('npm', ['run', '--silent', 'catalog:prepare'], { cwd, env })
}

for (const [reason, catalog, vary] of [
  ['different build bytes', valid, true],
  ['wrong catalogId', { ...valid, catalogId: 'other' }],
  ['non-array requires', { ...valid, requires: 'official' }],
  ['extra dependency', { ...valid, requires: ['official', 'other'] }],
  ['wrong dependency', { ...valid, requires: ['other'] }],
]) {
  test(`prepare rejects ${reason} without creating output`, async () => {
    await using temp = await mkdtempDisposable(join(tmpdir(), 'mobile-distribution-'))
    await assert.rejects(fixture(temp.path, catalog, { vary }), {
      code: 1, stdout: '',
      stderr: vary ? 'Catalog builds differ\n' : 'Expected the mobile catalog requiring only official\n',
    })
    assert.deepEqual(await Array.fromAsync(glob('dist', { cwd: temp.path })), [])
  })
}

test('an interrupted second write exposes neither file and leaves no staging directory', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'mobile-distribution-'))
  const preload = `
    import fs from 'node:fs/promises'
    import { syncBuiltinESMExports } from 'node:module'
    const write = fs.writeFile
    let count = 0
    fs.writeFile = async (path, data, options) => {
      if (++count !== 2) return write(path, data, options)
      await write(path, data.slice(0, 1), options)
      throw new Error('Interrupted write')
    }
    syncBuiltinESMExports()
  `
  await assert.rejects(fixture(temp.path, valid, { preload }), {
    code: 1, stdout: '', stderr: 'Interrupted write\n',
  })
  const entries = await Array.fromAsync(glob('dist/**/*', { cwd: temp.path }))
  assert.deepEqual(entries.filter(path => !['dist/pages', 'dist/pages/v0.1.0'].includes(path)), [])
})

test('retry installs a missing checksum without replacing the complete catalog', async () => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'mobile-distribution-'))
  const preload = `
    import fs from 'node:fs/promises'
    import { syncBuiltinESMExports } from 'node:module'
    const link = fs.link
    fs.link = async (src, dest) => {
      if (dest.endsWith('.sha256')) throw new Error('Checksum link failed')
      return link(src, dest)
    }
    syncBuiltinESMExports()
  `
  await assert.rejects(fixture(temp.path, valid, { preload }), {
    code: 1, stdout: '', stderr: 'Checksum link failed\n',
  })
  const file = join(temp.path, 'dist/pages/v0.1.0/catalog.json')
  const bytes = JSON.stringify(valid) + '\n'
  const digest = createHash('sha256').update(bytes).digest('hex')
  const original = await stat(file)
  assert.equal(await readFile(file, 'utf8'), bytes)
  await assert.rejects(readFile(`${file}.sha256`), { code: 'ENOENT' })
  assert.deepEqual(await Array.fromAsync(glob('dist/catalog-stage-*', { cwd: temp.path })), [])
  assert.deepEqual(await fixture(temp.path, valid), { stdout: '', stderr: '' })
  assert.equal((await stat(file)).ino, original.ino)
  assert.equal(await readFile(file, 'utf8'), bytes)
  assert.equal(await readFile(`${file}.sha256`, 'utf8'), `${digest}  catalog.json\n`)
})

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

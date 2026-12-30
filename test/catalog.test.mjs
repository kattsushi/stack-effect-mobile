import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { once } from 'node:events'
import { mkdir, mkdtempDisposable, readFile, readdir } from 'node:fs/promises'
import { createServer } from 'node:http'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { test } from 'node:test'
import { promisify } from 'node:util'
import { Effect } from 'effect'
import { Story } from 'effect/ui/testing'

test('one counter owns order, labels, action and update', async () => {
  const { logic, render } = await import('../catalog/templates/Counter.ts')
  const controls = {
    group: (...children) => children,
    text: label => ({ text: label }),
    button: (label, message) => ({ button: label, message }),
  }
  assert.deepEqual(render(controls, 0)[0], { text: '0' })
  const children = render(controls, 42)
  assert.deepEqual(children, [
    { text: '42' }, { button: 'Increment', message: { _tag: 'Increment' } },
  ])
  await Effect.runPromise(Effect.scoped(Effect.gen(function* () {
    const story = yield* Story.make(logic, {})
    assert.equal(story.model, 0)
    story.send(children[1].message)
    assert.equal(story.model, 1)
  })))
})

test('Hello shows the server message and permits retry after failure', async () => {
  const { makeHello, render, Message } = await import('../catalog/templates/Hello.ts')
  const { logic, FetchHello } = makeHello(Effect.never)
  const controls = {
    group: (...children) => children,
    status: label => label,
    button: (label, message) => ({ label, message }),
  }
  await Effect.runPromise(Effect.scoped(Effect.gen(function* () {
    const story = yield* Story.make(logic, {})
    const screen = () => render(controls, story.model)
    const action = { label: 'Fetch hello', message: Message.Fetch() }
    assert.deepEqual(screen(), ['Ready', action])
    story.send(screen()[1].message).expectExact(FetchHello.make({}))
    assert.deepEqual(screen(), ['Loading…'])
    story.resolve(FetchHello, Message.Failed())
    assert.deepEqual(screen(), ['Could not fetch hello. Try again.', action])
    story.send(screen()[1].message).expectExact(FetchHello.make({}))
    assert.deepEqual(screen(), ['Loading…'])
    story.resolve(FetchHello, Message.Received({ text: 'Hello from the server!' }))
    assert.deepEqual(screen(), ['Hello from the server!', action])
  })))
})

const cli = resolve('node_modules/stack-effect/dist/index.js')
const run = promisify(execFile)

async function generate(cwd, url, starter, env) {
  await mkdir(cwd)
  await run(process.execPath, [cli, 'create', 'demo', '--catalog', 'official',
    '--catalog', `mobile=${url}`, '--target', 'workspace/:workspace-typescript-6',
    '--target', `expo/mobile:mobile-${starter}`, '--runtime', 'node',
    '--package-manager', 'npm', '--typescript', '6', '--no-git', '--yes'], { cwd, env })
  const root = join(cwd, 'demo')
  const entries = await readdir(root, { recursive: true, withFileTypes: true })
  const files = {}
  for (const entry of entries.filter(e => e.isFile())) {
    const path = join(entry.parentPath, entry.name)
    files[path.slice(root.length + 1)] = await readFile(path, 'utf8')
  }
  return files
}

test('Official + mobile generate each native starter reproducibly', async t => {
  await using temp = await mkdtempDisposable(join(tmpdir(), 'stack-mobile-'))
  const env = { ...process.env, HOME: temp.path, XDG_CACHE_HOME: temp.path }
  const { stdout } = await run(process.execPath, [cli, 'catalog', 'build', 'catalog/registry.ts'], { env })
  assert.deepEqual(JSON.parse(stdout).requires, ['official'])
  await using server = createServer((_, res) => res.writeHead(200, { 'content-type': 'application/json' }).end(stdout))
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const url = `http://127.0.0.1:${server.address().port}/catalog.json`
  for (const starter of ['base', 'counter', 'hello']) {
    await t.test(starter, async () => {
      const files = await generate(join(temp.path, starter), url, starter, env)
      assert.deepEqual(await generate(join(temp.path, `${starter}-again`), url, starter, env), files)
      const pkg = JSON.parse(files['apps/mobile/package.json'])
      assert.equal(pkg.main, 'src/main.ts')
      assert.equal(pkg.scripts.start, 'expo start')
      assert.equal(pkg.scripts['type-check'], 'tsc --noEmit')
      assert.equal(pkg.dependencies['@effect/ui-native'], pkg.dependencies.effect)
      assert.equal(pkg.devDependencies['@types/react'], '~19.3.0')
      assert.equal(JSON.parse(files['apps/mobile/tsconfig.json']).compilerOptions.strict, true)
      assert.match(files['apps/mobile/metro.config.ts'], /NativeMetro.withEffectUi/)
      const main = files['apps/mobile/src/main.ts']
      assert.match(main, /NativeApp.register/)
      assert.doesNotMatch(main, /effect-harness|effectharness|\{\{stack:/)
      const expected = ['apps/mobile', 'packages/config-typescript']
      if (starter === 'counter') {
        expected.push('packages/counter')
        assert.match(main, /@repo\/counter\/Counter/)
        assert.match(main, /group: [^;]*?flex: 1, alignItems: "center", justifyContent: "center"/)
        assert.match(main, /button: [^;]*?minHeight: 48[^;]*?\.on\("press", message\)/)
        assert.match(files['packages/counter/src/Counter.ts'], /Component.define/)
      }
      if (starter === 'hello') {
        expected.push('packages/domain')
        assert.match(main, /NativeHttpClient.layer/)
        assert.match(files['packages/domain/src/HelloApi.ts'], /schemaBodyJson\(ApiResponse\)/)
        assert.ok(files['packages/domain/src/Api.ts'])
      }
      if (starter !== 'base') {
        const root = starter === 'counter' ? 'packages/counter' : 'packages/domain'
        assert.equal(JSON.parse(files[`${root}/package.json`]).scripts.test, 'vitest run')
        assert.ok(files[`${root}/src/${starter}.test.ts`])
      }
      assert.deepEqual(JSON.parse(files['package.json']).workspaces.toSorted(), expected)
      for (const [path, contents] of Object.entries(files)) {
        assert.doesNotMatch(path, /^apps\/web\/|\.[jt]sx$|\.html$/)
        if (path.endsWith('.ts')) assert.doesNotMatch(contents, /from ["']react(?:["'/]|-native)/)
      }
    })
  }
})

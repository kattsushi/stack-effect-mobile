import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { link, mkdir, mkdtempDisposable, readFile, writeFile } from 'node:fs/promises'
import { basename, join, resolve } from 'node:path'

function build() {
  return execFileSync(process.execPath, [process.env.npm_execpath, 'run', '--silent', 'catalog:build'])
}

async function prepare() {
  const bytes = build()
  if (!bytes.equals(build())) throw new Error('Catalog builds differ')
  const { catalogId, requires } = JSON.parse(bytes)
  if (catalogId !== 'mobile' || !Array.isArray(requires) ||
      requires.length !== 1 || requires[0] !== 'official') {
    throw new Error('Expected the mobile catalog requiring only official')
  }

  const dir = resolve('dist/pages/v0.1.0')
  const digest = createHash('sha256').update(bytes).digest('hex')
  const artifacts = [
    [join(dir, 'catalog.json'), bytes],
    [join(dir, 'catalog.json.sha256'), Buffer.from(`${digest}  catalog.json\n`)],
  ]
  await mkdir(dir, { recursive: true })
  // Check both for conflicts before installing either.
  const missing = []
  for (const [path, content] of artifacts) {
    try {
      if (!(await readFile(path)).equals(content)) throw new Error(`Conflicting artifact: ${path}`)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      missing.push([path, content])
    }
  }
  if (!missing.length) return

  await using stage = await mkdtempDisposable(resolve('dist/catalog-stage-'))
  for (const [path, content] of missing) {
    await writeFile(join(stage.path, basename(path)), content)
  }
  // Each hard link installs a complete file without overwriting a racing writer.
  // The pair is not atomic: a retry can fill in a missing second file.
  for (const [path] of missing) await link(join(stage.path, basename(path)), path)
}

try {
  await prepare()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}

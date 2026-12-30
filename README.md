# Stack Effect Mobile

Generate an Expo app with Effect UI Native and strict TypeScript. This catalog extends [Official](https://stack-effect.lloydrichards.dev/) through `@stack-effect/author`. No separate generator, AI agent or web client is required.

## Create an app with v0.1.0

Use Node 26, npm and internet access. Run this where you want your project. No checkout or local catalog server is needed.

```sh
npx stack-effect@0.30.0 create demo \
  --catalog official --catalog mobile=https://kattsushi.github.io/stack-effect-mobile/v0.1.0/catalog.json \
  --target workspace/:workspace-typescript-6 \
  --target expo/mobile:mobile-counter \
  --runtime node --package-manager npm --typescript 6 --no-git --yes
cd demo
npm install
npm run check
npm test
npm start --workspace apps/mobile
```

Keep the workspace target. Pick **one** starter per Expo app; each supplies its own `src/main.ts`:

- `mobile-base`: a single welcome screen. No example package or example test; skip `npm test`.
- `mobile-counter`: native press events and a tested state transition in `packages/counter`.
- `mobile-hello`: the Official `domain-api-contracts` schema, a typed HTTP client and a retryable screen in `packages/domain`. The test simulates command outcomes. Run Official's `server-http-api` separately for live requests. Set `EXPO_PUBLIC_HTTP_API_URL` to its origin before starting Expo if not using port 9000 on the Android emulator host (`10.0.2.2`) or localhost on iOS.

The generated `stack.effect.json` records the catalog URL. Choose your own app identifiers before native builds.

## Test local catalog changes

In this checkout, build and serve the JSON with Python 3:

```sh
npm ci --ignore-scripts
mkdir -p dist
npm run --silent catalog:build > dist/catalog.json
python3 -m http.server 48937 --bind 127.0.0.1 --directory dist
```

In another terminal, use `--catalog mobile=http://127.0.0.1:48937/catalog.json` instead of the published URL above. Keep `--catalog official`. Serve the local catalog again at the same address for later catalog operations.

## Prepare v0.1.0 locally

With Node 26 and the dependencies installed as above, run from the checkout:

```sh
npm run catalog:prepare
(cd dist/pages/v0.1.0 && sha256sum -c catalog.json.sha256)
```

Expect `catalog.json: OK`. Preparation builds twice, compares the exact bytes and checks that `mobile` requires only `official`. It stages `catalog.json` and its SHA-256 checksum in `dist/pages/v0.1.0/`. Identical files are reused; a conflict stops preparation without replacing either file. Inspect the difference before choosing a new version.

Keep `dist/` and `dist/pages/` on the same filesystem with hard-link support. Preparation writes all missing files in a private directory under `dist/`, outside Pages, before linking them into place. Each file appears atomically, **not the pair**. If interrupted, rerun preparation and verify the checksum before publishing. A forced stop may leave a `dist/catalog-stage-*` directory; remove it only after confirming no preparation is using it.

This command does not publish anything. GitHub Pages serves the [v0.1.0 catalog](https://kattsushi.github.io/stack-effect-mobile/v0.1.0/catalog.json) and [SHA-256 checksum](https://kattsushi.github.io/stack-effect-mobile/v0.1.0/catalog.json.sha256) from the `gh-pages` branch.

The checksum verifies local bytes against the sidecar, not the publisher's identity. The two builds check repeatability now, not future builds against a changing Official catalog.

## Verify the catalog

Run `npm test` **in this checkout**. The suite exercises state and presentation, then generates each starter twice with the CLI in temporary directories and compares every generated file. It does not install app dependencies or boot a device.

Reproducibility covers generation given the same CLI, catalog contents, recipe and environment. Official is a live source; its contents and npm dependency ranges can change. Commit the generated project's lockfile after installation and use `npm ci` for subsequent installs.

[Registry](catalog/registry.ts) · [Templates](catalog/templates) · [Catalog tests](test/catalog.test.mjs)

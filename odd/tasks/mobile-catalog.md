# Stack Effect Mobile
feat/mobile-catalog · local only · Node 26

## Specs
S1. «quiero que el catalog sea solo para mobile y no tiene que ver con el harness» — «Sí, crear el repo hermano local»
S2. «para empezar un proyecto ya con la calidad de codigo que produce este harness pero de forma inicialmente de forma deterministica» — «mobile-base», «mobile-counter», «mobile-hello»

## Tasks
T1 · S1–S2 · parent · done · Independent Expo catalog, three starters, behavior and repeatability checks, local usage. d4d783b.

## Log
L1. «ok vamos con esa recomendacion»
L2. «Sí, crear el repo hermano local» — phases 1–2 only. No publication or changes to effect-harness.
L3. RED: missing registry/templates, then missing generated test scripts. GREEN: npm test 6/6 (8 s), identical file pairs, three generated lint/type checks and both example Vitest suites passed. Independent verification passed. 525 lines incl. lockfile; high/high_risk (dependencies); review-b51e590b7627327f approved. npm audit reported three moderate findings in generated Expo installs; no forced downgrade. Device execution and distribution deferred.
L4. «ok corrigelo» — On Android 16 (API 36, 720 × 1280, Expo Go 58.0.7), the generated counter stayed at 0 after two taps near the status bar. The generated-layout regression check failed before the fix. Centered the controls and gave Increment a minimum height of 48. Catalog tests passed 6/6, including identical file pairs. The regenerated counter passed lint, type checks and Vitest using the audited lockfile. Two taps now show 0 → 1 → 2.
L5. Android validation used this catalog, not the earlier prototype. Base displayed Welcome!; Hello showed an error with the server offline, then returned Hello Effect! on retry against Official server-http-api. Metro used EXPO_PACKAGER_PROXY_URL=http://10.0.2.2:<port> for the emulator. No standalone APK or iOS validation.
L6. Full and --omit=dev audits of all three generated lockfiles reported three moderate entries each: expo 58.1.5 → @expo/fingerprint 0.22.0 → minimatch 10.2.6 (GHSA-g3hv-75wg-m249, GHSA-c859-jr93-m5j4). Runtime exposure remains unverified. No forced downgrade.
L7. «Registrar la corrección y planificar la distribución» — local commit only. Distribution proposal: serve a versioned catalog.json over HTTPS alongside Official; verify the hosted bytes and regenerate all three starters against the pinned URL before recommending it. Publication requires a separate decision.

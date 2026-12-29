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

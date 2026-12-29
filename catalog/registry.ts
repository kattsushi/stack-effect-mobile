import * as C from "@stack-effect/author"
import { Effect } from "effect"
import { FetchHttpClient } from "effect/http"

const official = C.external("official")
const pkg = C.packageJson()
const version = "4.2.2"
const runtime = pkg.dependency("effect", version)

const expo = C.target({
  kind: "expo",
  title: "Effect UI Native",
  description: "Choose one mobile starter per Expo app",
  requiredModules: [],
  supportedRuntimes: ["node"],
  contributions: [
    C.file(C.targetPath("package.json"), JSON.stringify({
      name: "{{stack:packageName}}", private: true, type: "module", main: "src/main.ts"
    })),
    runtime,
    pkg.dependency("@effect/ui-native", version),
    pkg.dependency("expo", "~58.1.0"),
    pkg.dependency("react", "19.3.0"),
    pkg.devDependency("@types/react", "~19.3.0"),
    pkg.dependency("react-native", "0.88.1"),
    pkg.script("start", "expo start"),
    pkg.script("type-check", "tsc --noEmit"),
    C.file(C.targetPath("tsconfig.json"), JSON.stringify({
      extends: "expo/tsconfig.base", compilerOptions: { strict: true }, include: ["src", "metro.config.ts"]
    })),
    C.copy("templates/metro.config.ts", C.targetPath("metro.config.ts"))
  ]
})

function entry(name: string, template: string) {
  return [
    C.file(C.targetPath("app.json"), JSON.stringify({ expo: { name, slug: name.toLowerCase() } })),
    C.copy(`templates/${template}`, C.targetPath("src/main.ts"))
  ]
}

const base = C.module("mobile-base", {
  title: "Base", description: "Start with a single native screen", on: [expo],
  contributions: entry("Mobile", "baseMain.ts")
})

const counterPackage = official.target("package").named("counter")
const counterLogic = C.module("counter-logic", {
  title: "Counter logic", description: "Counter state, actions and presentation", on: [counterPackage],
  contributions: [
    runtime,
    pkg.script("test", "vitest run"),
    C.copy("templates/counter.test.ts", C.targetPath("src/counter.test.ts")),
    C.copy("templates/Counter.ts", C.targetPath("src/Counter.ts")),
    pkg.export("./Counter", "./src/Counter.ts")
  ]
})
const logic = C.requiresModule(counterLogic, { on: counterPackage, role: "logic" })
const counter = C.module("mobile-counter", {
  title: "Counter", description: "Update a counter with a native press", on: [expo],
  dependencies: [logic],
  contributions: [pkg.workspace(logic.packageName), ...entry("Counter", "counterMain.ts")]
})

const domain = official.target("package").named("domain")
const helloLogic = C.module("hello-logic", {
  title: "Hello logic", description: "Load and decode the Official greeting", on: [domain],
  dependencies: [C.requiresModule(official.module("domain-api-contracts"), { on: domain })],
  contributions: [
    runtime,
    pkg.script("test", "vitest run"),
    C.copy("templates/hello.test.ts", C.targetPath("src/hello.test.ts")),
    C.copy("templates/Hello.ts", C.targetPath("src/Hello.ts")),
    C.copy("templates/HelloApi.ts", C.targetPath("src/HelloApi.ts")),
    pkg.export("./Hello", "./src/Hello.ts"),
    pkg.export("./HelloApi", "./src/HelloApi.ts")
  ]
})
const client = C.requiresModule(helloLogic, { on: domain, role: "client" })
const hello = C.module("mobile-hello", {
  title: "Hello", description: "Call the Official HTTP API from a native screen", on: [expo],
  dependencies: [client],
  contributions: [pkg.workspace(client.packageName), ...entry("Hello", "helloMain.ts")]
})

const source = C.loadOfficialCatalog().pipe(Effect.provide(FetchHttpClient.layer))
export default C.define("mobile", { official: source }, Effect.gen(function* () {
  yield* expo
  yield* base
  yield* counterLogic
  yield* counter
  yield* helloLogic
  yield* hello
})).pipe(Effect.provide(C.BuildRoot.layer(".")))

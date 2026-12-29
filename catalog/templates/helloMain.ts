import { Native, NativeApp, NativeHttpClient } from "@effect/ui-native"
import { Effect } from "effect"
import { makeHello, render } from "{{stack:dependencyPackage=mobile-hello/client}}/Hello"
import { fetchHello } from "{{stack:dependencyPackage=mobile-hello/client}}/HelloApi"

const host = process.env.EXPO_OS === "android" ? "10.0.2.2" : "localhost"
const origin = process.env.EXPO_PUBLIC_HTTP_API_URL ?? `http://${host}:9000`
const { logic } = makeHello(fetchHello(origin).pipe(Effect.provide(NativeHttpClient.layer)))

const App = Native.component(logic).make({
  view: (h, model) => render({
    status: (label) => h.text.style({ fontSize: 24, color: "#15342f" }).children(label),
    button: (label, message) => h.view.style({
      backgroundColor: "#155e52", borderRadius: 12, paddingVertical: 16, paddingHorizontal: 28
    }).on("press", message).children(h.text.style({ fontSize: 16, color: "#ffffff" }).children(label)),
    group: (...children) => h.view.style({
      flex: 1, alignItems: "center", justifyContent: "center", padding: 32, gap: 24
    }).children(...children)
  }, model)
})

NativeApp.register(NativeApp.mount(App, {}))

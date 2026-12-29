import { Effect, Schema } from "effect"
import { Command, Component, UiSchema } from "effect/ui"

const Model = UiSchema.TaggedEnum({
  Ready: {},
  Loading: {},
  Success: { text: Schema.String },
  Failure: {}
})

export const Message = UiSchema.TaggedEnum({
  Fetch: {},
  Received: { text: Schema.String },
  Failed: {}
})

export function makeHello<E>(request: Effect.Effect<string, E>) {
  const FetchHello = Command.make("FetchHello", { args: {} }, () =>
    request.pipe(Effect.match({
      onSuccess: (text) => Message.Received({ text }),
      onFailure: () => Message.Failed()
    })))

  const logic = Component.define({
    name: "Hello",
    model: Model,
    message: Message
  }).logic({
    init: () => Model.Ready(),
    update: {
      Fetch: ($) => $.set(Model.Loading()).run(FetchHello.make({})),
      Received: (_, { text }) => Model.Success({ text }),
      Failed: () => Model.Failure()
    }
  })

  return { logic, FetchHello }
}

type Controls<Status, Button, Group> = {
  status: (label: string) => Status
  button: (label: string, message: typeof Message.Type) => Button
  group: (...children: Array<Status | Button>) => Group
}

export function render<Status, Button, Group>(
  controls: Controls<Status, Button, Group>,
  model: typeof Model.Type
): Group {
  const status = controls.status(Model.match(model, {
    Ready: () => "Ready",
    Loading: () => "Loading…",
    Success: ({ text }) => text,
    Failure: () => "Could not fetch hello. Try again."
  }))
  return model._tag === "Loading"
    ? controls.group(status)
    : controls.group(status, controls.button("Fetch hello", Message.Fetch()))
}

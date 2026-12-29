import { Effect } from "effect"
import { Story } from "effect/ui/testing"
import { expect, test } from "vitest"
import { makeHello, Message } from "./Hello"

test("a failed request can be retried without restarting the screen", () =>
  Effect.runPromise(Effect.scoped(Effect.gen(function* () {
    const { logic, FetchHello } = makeHello(Effect.never)
    const story = yield* Story.make(logic, {})
    expect(story.model._tag).toBe("Ready")
    story.send(Message.Fetch()).expectExact(FetchHello.make({}))
    expect(story.model._tag).toBe("Loading")
    story.resolve(FetchHello, Message.Failed())
    expect(story.model._tag).toBe("Failure")
    story.send(Message.Fetch()).expectExact(FetchHello.make({}))
    story.resolve(FetchHello, Message.Received({ text: "Welcome" }))
    expect(story.model).toMatchObject({ _tag: "Success", text: "Welcome" })
  }))))

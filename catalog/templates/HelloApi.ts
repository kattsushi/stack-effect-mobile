import { Effect } from "effect"
import { HttpClient, HttpClientResponse } from "effect/http"
import { ApiResponse } from "{{stack:packageName}}/Api"

export const fetchHello = (baseUrl: string) =>
  HttpClient.get(`${baseUrl}/hello/`).pipe(
    Effect.flatMap(HttpClientResponse.filterStatusOk),
    Effect.flatMap(HttpClientResponse.schemaBodyJson(ApiResponse)),
    Effect.map((response) => response.message)
  )
